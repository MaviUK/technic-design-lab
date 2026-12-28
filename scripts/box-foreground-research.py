"""Rectangle-only foreground research. No mask truth, real-photo annotations,
semantic model, network calls, or generated imagery enter the proposer.
A candidate is just an original-source overlay requiring explicit review.
"""
from pathlib import Path
import argparse, hashlib, json, math
import cv2
import numpy as np

SCHEMA = "technic-box-foreground-research-v1"
MAX_SIDE = 640
MIN_CONSENSUS = .92
cv2.setNumThreads(1)
cv2.setRNGSeed(19027)

def digest(x):
    return hashlib.sha256(x).hexdigest()

def clip_box(b, w, h):
    x0,y0,x1,y1 = [int(round(v)) for v in b]
    x0=max(2,min(w-3,x0)); x1=max(2,min(w-3,x1))
    y0=max(2,min(h-3,y0)); y1=max(2,min(h-3,y1))
    if x1-x0<28 or y1-y0<22: return None
    return (x0,y0,x1,y1)

def boxes(rgb, supplied, mode):
    h,w=rgb.shape[:2]
    def rel(a):return [a[0]*w,a[1]*h,a[2]*w,a[3]*h]
    if mode=="assisted":
        if supplied is None: return []
        x0,y0,x1,y1=supplied
        a=[supplied,[x0-.015*w,y0-.015*h,x1+.015*w,y1+.015*h],
           [x0-.035*w,y0-.025*h,x1+.035*w,y1+.025*h]]
    else:
        # Detector-free central framing hypotheses. No box or mask truth
        # from an annotation is consumed in automatic mode.
        a=[rel(v) for v in [(.025,.025,.975,.975),(.045,.05,.955,.95),
             (.025,.075,.975,.955),(.05,.025,.95,.975),
             (.075,.07,.925,.93),(.035,.04,.965,.96)]]
        # A separate source-driven border-contrast localisation. Compare
        # small fixed colour prototypes from actual original border pixels.
        lab=cv2.cvtColor(rgb,cv2.COLOR_RGB2LAB).astype(np.float32)
        m=max(2,round(min(w,h)*.035))
        border=np.concatenate([lab[:m].reshape(-1,3),lab[-m:].reshape(-1,3),
          lab[:, :m].reshape(-1,3),lab[:, -m:].reshape(-1,3)])
        border=border[::max(1,len(border)//4000)]
        if len(border)>=16:
            k=min(8,len(np.unique(border,axis=0)))
            if k>=2:
                _,_,centres=cv2.kmeans(border,k,None,(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,30,.2),1,cv2.KMEANS_PP_CENTERS)
                d=np.min(np.sum((lab[:,:,None,:]-centres[None,None,:,:])**2,axis=3),axis=2)
                d=cv2.GaussianBlur(d,(7,7),0)
                binary=(d>=max(100,float(np.quantile(d,.66)))).astype(np.uint8)
                step=max(3,round(min(w,h)*.025)|1)
                binary=cv2.morphologyEx(binary,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(step,step)))
                n,_,stats,_=cv2.connectedComponentsWithStats(binary,connectivity=8)
                if n>1:
                    j=1+int(np.argmax(stats[1:,cv2.CC_STAT_AREA]))
                    x,y,bw,bh,c=stats[j]
                    if .04*w*h<c<.7*w*h and abs(x+bw/2-w/2)<.2*w and abs(y+bh/2-h/2)<.23*h:
                        a.append([x-.045*w,y-.045*h,x+bw+.045*w,y+bh+.045*h])
    out=[]
    for b in a:
        q=clip_box(b,w,h)
        if q and q not in out:out.append(q)
    return out

def clean(raw):
    n,lab,stats,_=cv2.connectedComponentsWithStats(raw.astype(np.uint8),connectivity=8)
    if n<2: return None,{"reason":"empty"}
    order=sorted(range(1,n),key=lambda j:int(stats[j,cv2.CC_STAT_AREA]),reverse=True)
    total=int(stats[1:,cv2.CC_STAT_AREA].sum()); biggest=int(stats[order[0],cv2.CC_STAT_AREA])
    # Never quietly choose one car out of a scene containing another large
    # component. Only tiny islands are treated as segmentation debris.
    removed=total-biggest
    if total<=0 or removed/total>.02 or any(stats[j,cv2.CC_STAT_AREA]>max(24,total*.009) for j in order[1:]):
        return None,{"reason":"competing components","discarded":removed,"total":total}
    m=(lab==order[0]).astype(np.uint8)
    # Fill only small enclosed holes, with the quantity explicitly recorded.
    # Large enclosed regions require human outline review, not invention.
    inv=(1-m).astype(np.uint8)
    n,labels,stats,_=cv2.connectedComponentsWithStats(inv,connectivity=8)
    border=set(labels[0])|set(labels[-1])|set(labels[:,0])|set(labels[:,-1])
    holes=[j for j in range(1,n) if j not in border]
    fill=sum(int(stats[j,cv2.CC_STAT_AREA]) for j in holes)
    if fill>biggest*.035:return None,{"reason":"large enclosed holes","holePixels":fill}
    for j in holes:m[labels==j]=1
    return m,{"discardedPixels":removed,"filledHolePixels":fill,"rawForeground":total}

def edge_map(rgb):
    lab=cv2.cvtColor(rgb,cv2.COLOR_RGB2LAB).astype(np.float32)
    gx=cv2.Sobel(lab,cv2.CV_32F,1,0,ksize=3)/8
    gy=cv2.Sobel(lab,cv2.CV_32F,0,1,ksize=3)/8
    g=np.sqrt(np.sum(gx*gx+gy*gy,axis=2))
    local=cv2.dilate(g,np.ones((3,3),np.uint8))
    threshold=max(5.,float(np.quantile(g,.75)))
    return local,threshold

def side_lower_contour(m):
    # A padded crop can erase wheels without contacting the source or seed
    # frame. Require two distinct lower lobes with plausible, non-flat arcs.
    # This is conservative silhouette evidence, not semantic wheel detection.
    yy,xx=np.where(m>0)
    if not len(xx):return None
    x0,x1,y0,y1=int(xx.min()),int(xx.max()),int(yy.min()),int(yy.max())
    bw,bh=x1-x0+1,y1-y0+1
    bottom=np.max(np.where(m[y0:y1+1,x0:x1+1]>0,np.arange(y0,y1+1)[:,None],-1),axis=0)
    deep=max(2,bh*.12)
    runs=[];start=None
    for j in range(bw+1):
        if j<bw and bottom[j]>=y1-deep:
            if start is None:start=j
        elif start is not None:
            if j-start>=bw*.035:runs.append((start,j))
            start=None
    if any(b-a>=bw*.33 for a,b in runs):return None
    ranked=sorted(runs,key=lambda p:p[1]-p[0],reverse=True)
    if len(ranked)<2:return None
    (a,b),(c,d)=sorted(ranked[:2])
    aw,cw=b-a,d-c
    ax,cx=(a+b-1)/2,(c+d-1)/2
    radius=lambda width:(width*width/4+deep*deep)/(2*deep)
    rad=(radius(aw)+radius(cw))/2
    if not (.37*bw<cx-ax<.88*bw and ax>.04*bw and cx<.96*bw and .045*bw<=rad<=.18*bw and max(aw,cw)/min(aw,cw)<1.8):return None
    # At most 72% of either lower lobe may sit at its own deepest
    # horizontal plateau; a hard crop often leaves such a broad flat chord.
    flat=[]
    for lo,hi in [(a,b),(c,d)]:
        seg=bottom[lo:hi]
        plateau=float(np.count_nonzero(seg==seg.max())/len(seg))
        if plateau>.72:return None
        flat.append(round(plateau,6))
    return {"centreX":[round(x0+ax,3),round(x0+cx,3)],"arcWidths":[aw,cw],
      "estimatedDiameterPx":round(2*rad,3),"flatBottomFraction":flat,
      "twoLowerLobes":True,"semanticWheelDetection":False}
    
def quality(m, b, view, edges, threshold):
    h,w=m.shape;n=int(m.sum())
    yy,xx=np.where(m>0)
    if not len(xx):return None,"empty after cleanup"
    x0,x1,y0,y1=int(xx.min()),int(xx.max()),int(yy.min()),int(yy.max())
    bw,bh=x1-x0+1,y1-y0+1
    fraction=n/(w*h);ratio=bw/bh;fill=n/(bw*bh)
    if min(x0,y0,w-1-x1,h-1-y1)<2:return None,"source clipped"
    if not .06<=fraction<=.86 or fill<.35 or fill>.99:return None,"object extent or fill"
    if abs((x0+x1)/2-w/2)>.23*w or abs((y0+y1)/2-h/2)>.23*h:return None,"off-centre dominant object"
    if (view=="side" and not 1.5<=ratio<=6.5) or (view in ("front","rear") and not .65<=ratio<=2.8) or (view=="top" and not 1.3<=ratio<=6.5):return None,"assigned view extent"
    lower=side_lower_contour(m) if view=="side" else None
    if view=="side" and lower is None:return None,"side lower contour lacks two distinct visible wheel arcs"
    kernel=np.ones((3,3),np.uint8)
    boundary=(m>0)&(cv2.erode(m,kernel)==0)
    total=int(boundary.sum())
    if total<40:return None,"insufficient source contour"
    # Reject a proposed boundary that has simply followed the artificial
    # rectangle cut, including a cropped object touching image edges.
    xa,ya,xb,yb=b
    seed_margins=[x0-xa,y0-ya,xb-1-x1,yb-1-y1]
    # Even a short artificial boundary can truncate a wheel/bumper. A
    # candidate must have a two-pixel background moat within its OWN seed box.
    if min(seed_margins)<2:return None,"seed rectangle may truncate an object"
    yy,xx=np.where(boundary)
    hugging=np.count_nonzero((abs(xx-xa)<=1)|(abs(xx-xb+1)<=1)|(abs(yy-ya)<=1)|(abs(yy-yb+1)<=1))/total
    if hugging>.055:return None,"contour follows initialization rectangle"
    support=float(np.mean(edges[boundary]>=threshold));strength=float(np.mean(edges[boundary]))
    if support<.48 or strength<7:return None,"weak original contour evidence"
    return {"bounds":[x0,y0,x1,y1],"pixels":n,"fraction":round(fraction,6),"aspect":round(ratio,6),
      "fill":round(fill,6),"boundaryPixels":total,"boundarySupport":round(support,6),
      "boundaryGradient":round(strength,6),"rectangleHugging":round(hugging,6),"seedMargins":seed_margins,"sideLowerContour":lower},None

def propose(rgba, view, supplied=None, mode="automatic"):
    h,w=rgba.shape[:2];rgb0=rgba[:,:,:3].copy()
    s=min(1,MAX_SIDE/max(w,h));sw,sh=round(w*s),round(h*s)
    rgb=cv2.resize(rgb0,(sw,sh),interpolation=cv2.INTER_AREA) if s<1 else rgb0
    sb=None if supplied is None else [supplied[0]*sw/w,supplied[1]*sh/h,supplied[2]*sw/w,supplied[3]*sh/h]
    edge,threshold=edge_map(rgb)
    options=[];rows=[];cut_signals={q:[] for q in ('left','top','right','bottom')}
    for i,b in enumerate(boxes(rgb,sb,mode)):
        row={"seedBox":list(b),"index":i};rows.append(row)
        x0,y0,x1,y1=b;mask=np.zeros((sh,sw),np.uint8)
        bg=np.zeros((1,65),np.float64);fg=np.zeros((1,65),np.float64)
        try:
            cv2.setRNGSeed(19027+i)
            cv2.grabCut(rgb,mask,(x0,y0,x1-x0,y1-y0),bg,fg,4,cv2.GC_INIT_WITH_RECT)
        except cv2.error:
            row["reason"]="rectangle graph did not establish both source classes";continue
        raw=((mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD)).astype(np.uint8)
        m,cleanup=clean(raw);row["cleanup"]=cleanup
        if m is None:row["reason"]=cleanup["reason"];continue
        q,why=quality(m,b,view,edge,threshold)
        if q is None:
            row["reason"]=why
            if why=="seed rectangle may truncate an object":
                yy,xx=np.where(m>0);margins=[int(xx.min())-x0,int(yy.min())-y0,x1-1-int(xx.max()),y1-1-int(yy.max())]
                edge_margins=[x0,y0,sw-x1,sh-y1];sizes=[sw,sh,sw,sh]
                hits=[side for j,side in enumerate(cut_signals) if margins[j]<2 and edge_margins[j]<=max(3,.035*sizes[j])]
                row["nearImageEdgeCutSignals"]=hits
                for side in hits:cut_signals[side].append(i)
            continue
        row["quality"]=q;options.append((i,m,row))
    veto={side:ids for side,ids in cut_signals.items() if len(ids)>=2}
    if veto:return None,{"status":"withheld","reason":"repeated source-near crop signal","edgeCutVeto":veto,"options":rows}
    if len(options)<2:return None,{"status":"withheld","reason":"fewer than two credible source contours","options":rows}
    # Agreement of genuinely distinct rectangle initialisations, not new
    # camera evidence. No manual target is passed to the selection function.
    ranked=[]
    for i,m,row in options:
        agree=[]
        for j,n,_ in options:
            if j==i:continue
            union=int(np.count_nonzero((m|n)>0));inter=int(np.count_nonzero((m&n)>0));score=inter/union if union else 0
            agree.append(score)
        supporters=sum(q>=MIN_CONSENSUS for q in agree)
        stable=sorted(agree,reverse=True)
        row["consensus"]={"supporters":supporters,"bestIoU":round(stable[0],6),"medianIoU":round(float(np.median(agree)),6)}
        if supporters<1:continue
        # Distinct competing high-confidence initialisations are visible in
        # the report; withhold if fewer than half support the winner.
        if supporters+1<math.ceil(len(options)/2):continue
        value=(supporters,stable[0],row["quality"]["boundarySupport"],row["quality"]["boundaryGradient"],-i)
        ranked.append((value,m,row))
    if not ranked:return None,{"status":"withheld","reason":"credible contours disagree","options":rows}
    ranked.sort(key=lambda q:q[0],reverse=True)
    _,m,row=ranked[0]
    if s<1:m=cv2.resize(m,(w,h),interpolation=cv2.INTER_NEAREST)
    lower=side_lower_contour(m) if view=="side" else None
    if view=="side" and lower is None:return None,{"status":"withheld","reason":"full-size lower contour lacks two distinct visible wheel arcs","options":rows}
    if np.any((m>0)&(rgba[:,:,3]<32)):return None,{"status":"withheld","reason":"proposal invents opaque pixels","options":rows}
    return m,{"status":"proposed-not-reviewed","selectedIndex":row["index"],"selection":row,
      "options":rows,"sourceSize":[w,h],"graphSize":[sw,sh],"fullSizeSideLowerContour":lower,"reviewRequired":True}

def main():
    p=argparse.ArgumentParser();p.add_argument("manifest");p.add_argument("output");args=p.parse_args()
    src=Path(args.manifest);out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
    manifest=json.loads(src.read_text());rows=[]
    assert manifest["schema"]=="technic-box-foreground-input-v1"
    for item in manifest["inputs"]:
        assert set(item)=={"id","view","rgba","width","height","sha256","box"}
        name=item["id"];assert name and all(c.isalnum() or c in "-_" for c in name)
        w,h=item["width"],item["height"];assert 40<=w<=900 and 30<=h<=900
        raw=(src.parent/item["rgba"]).read_bytes();assert len(raw)==w*h*4 and digest(raw)==item["sha256"]
        im=np.frombuffer(raw,np.uint8).reshape(h,w,4)
        for mode in ("automatic","assisted"):
            if mode=="assisted" and item["box"] is None:continue
            m,info=propose(im,item["view"],item["box"] if mode=="assisted" else None,mode)
            r={"id":name,"view":item["view"],"mode":mode,"sourceSha256":digest(raw),"reviewRequired":True,
               "semanticSegmentationCertified":False,"independentCamera":False,"physicalFitCertified":False,**info}
            if m is not None:
                data=m.astype(np.uint8).tobytes();filename=name+"-"+mode+".mask"
                (out/filename).write_bytes(data);r.update({"mask":filename,"maskSha256":digest(data)})
            rows.append(r)
            print("BOX_FOREGROUND_PROPOSAL "+json.dumps({k:v for k,v in r.items() if k!="options"},separators=(",",":")),flush=True)
        assert digest(im.tobytes())==item["sha256"]
    (out/"box-proposals.json").write_text(json.dumps({"schema":SCHEMA,"opencvVersion":cv2.__version__,"sourceSelectionUsesTruth":False,"rows":rows}))
if __name__=="__main__":main()
