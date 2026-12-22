import zipfile,pickle,collections,numpy as np,onnx,onnxruntime as ort,time
from onnx import helper as h,numpy_helper as nh,TensorProto as T
from PIL import Image
import sys,os,glob
from scipy.ndimage import label,binary_dilation
from scipy.ndimage import gaussian_filter
from scipy.ndimage import distance_transform_edt as edt
def load(p):
    z=zipfile.ZipFile(p);root=z.namelist()[0].split('/')[0]
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n=='_rebuild_tensor_v2':
                def f(st,off,size,stride,*a):
                    a=np.frombuffer(z.read(f'{root}/data/{st}'),np.float32)
                    return a[off:off+int(np.prod(size))].reshape(size).copy()
                return f
            if n=='OrderedDict': return collections.OrderedDict
            if m=='torch': return n
            raise Exception((m,n))
        def persistent_load(s,i): return i[2]
    d=U(z.open(f'{root}/data.pkl')).load();return d.get('params_ema',d)
def build(w):
    N=[];I=[nh.from_array(v,k) for k,v in w.items()];c=[0]
    I+=[nh.from_array(np.float32(.2),'p2'),nh.from_array(np.float32([1,1,2,2]),'sc')]
    def op(t,i,**a):
        c[0]+=1;o=f't{c[0]}';N.append(h.make_node(t,i,[o],**a));return o
    cv=lambda n,x:op('Conv',[x,n+'.weight',n+'.bias'],pads=[1]*4,kernel_shape=[3,3])
    lr=lambda x:op('LeakyRelu',[x],alpha=.2)
    res=lambda x,y:op('Add',[x,op('Mul',[y,'p2'])])
    f=cv('conv_first','x');y=f
    for b in range(1+max(int(k.split('.')[1]) for k in w if k.startswith('body.'))):
        s=y
        for r in '123':
            xs=[y]
            for k in range(1,6):
                q=cv(f'body.{b}.rdb{r}.conv{k}',op('Concat',xs,axis=1) if k>1 else y);xs.append(lr(q) if k<5 else q)
            y=res(y,xs[-1])
        y=res(s,y)
    y=op('Add',[f,cv('conv_body',y)])
    for u in('conv_up1','conv_up2'): y=lr(cv(u,op('Resize',[y,'','sc'],mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor')))
    o=cv('conv_last',lr(cv('conv_hr',y)))
    g=h.make_graph(N,'g',[h.make_tensor_value_info('x',T.FLOAT,[1,3,None,None])],[h.make_tensor_value_info(o,T.FLOAT,None)],I)
    m=h.make_model(g,opset_imports=[h.make_opsetid('',13)]);m.ir_version=8
    return ort.InferenceSession(m.SerializeToString(),providers=['CPUExecutionProvider'])
TAM=320
S=build(load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'RealESRGAN_x4plus_anime_6B.pth')))
def run(a):
    a=np.pad(a,((10,10),(10,10),(0,0)),mode='edge')
    return np.clip(S.run(None,{'x':a.transpose(2,0,1)[None].astype(np.float32)})[0][0].transpose(1,2,0),0,1)[40:-40,40:-40]
def rs(a,w,h,f=Image.BICUBIC): return np.dstack([np.asarray(Image.fromarray(a[...,c].astype(np.float32)).resize((w,h),f)) for c in range(a.shape[2])])
def amplia(ent,sai):
    im=Image.open(ent).convert('RGBA');im=im.crop((0,0)+im.size)
    if max(im.size)>420: im.thumbnail((420,420),Image.LANCZOS)
    P=np.asarray(im).astype(np.float32)/255;a=P[...,3:];h,w=a.shape[:2]
    W=P[...,:3]*a+1-a;U=run(W)
    D=W-rs(U,w,h,Image.BOX);D=np.dstack([gaussian_filter(D[...,c],2.5) for c in range(3)])
    U=np.clip(U+rs(D,w*4,h*4),0,1)
    if a.min()>.99: A=np.ones(U.shape[:2],np.float32);F=U
    else:
        A=run(np.repeat(a,3,2)).mean(2);A[A<.02]=0;A[A>.98]=1
        if (A>=.97).any():
            j=edt(A<.97,return_distances=False,return_indices=True);N=U[j[0],j[1]]
        else: N=U
        k=A[...,None];un=np.clip((U-(1-k))/np.maximum(k,.05),0,1);m=np.clip((k-.5)/.45,0,1);F=un*m+N*(1-m)
    M=np.dstack([F*A[...,None],A]);e=TAM/max(w,h)/4;M=np.clip(rs(M,round(w*4*e),round(h*4*e),Image.LANCZOS),0,1)
    A2=M[...,3:];C=np.where(A2>.004,np.clip(M[...,:3]/np.maximum(A2,.004),0,1),0)
    Image.fromarray((np.dstack([C,A2])*255+.5).astype(np.uint8),'RGBA').save(sai,'WEBP',quality=92,method=5)
    V=rs(np.dstack([C*A2+1-A2]),w,h,Image.BOX);return float(np.abs(V-W).mean())
def braga(p):
    m=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)/255;l=m[...,:3].mean(2)
    lb,_=label(l>.5);r=lb==lb[90,160]
    d=binary_dilation(r,iterations=2);o=m.copy()
    a=np.where(r|d,np.clip(1-l,0,1),1);a[r&(l>.85)]=0
    o[...,3]*=a;k=d&(a<.999);o[k,:3]=np.clip((m[k,:3]-(1-a[k])[:,None])/np.maximum(a[k],.05)[:,None],0,1)
    Image.fromarray((o*255+.5).astype(np.uint8),'RGBA').save(p,'WEBP',quality=92,method=5)
if __name__=='__main__':
    ent,sai=sys.argv[1:3];L=sorted(glob.glob(ent+'/*')) if os.path.isdir(ent) else [ent]
    os.makedirs(sai,exist_ok=True)
    for f in L:
        o=os.path.join(sai,os.path.basename(f)+'.webp')
        if os.path.exists(o): continue
        try:
            print(os.path.basename(f),round(amplia(f,o),4),flush=True)
            if os.path.basename(f)=='team_2999_image': braga(o)
        except Exception as e: print('ERRO',f,e,flush=True)
