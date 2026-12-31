"""Records the reading voice with Kokoro (Apache 2.0), one mp3 for each line that tools/lines.js lists.
Run `python3 record.py en`, then `zh`, in a folder with lines.json (node tools/lines.js > lines.json) and the models:
  github.com/thewh1teagle/kokoro-onnx releases: kokoro-v1.0.onnx, voices-v1.0.bin, kokoro-v1.1-zh.onnx, voices-v1.1-zh.bin
  github.com/k2-fsa/sherpa-onnx releases: the sense-voice model that listens back, and tokens.txt from kokoro-multi-lang-v1_1 (as config-zh.json)
Lines that already have an mp3 are skipped. Copy out/*.mp3 to audio/ and list the keys in js/voice.js."""
import sys,json,os,re,time,subprocess,numpy as np,logging,difflib,warnings
warnings.filterwarnings('ignore');logging.disable(logging.CRITICAL)
import onnxruntime as rt,sherpa_onnx
from kokoro_onnx import Kokoro
L=sys.argv[1]
so=rt.SessionOptions();so.intra_op_num_threads=1
D='sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/'
asr=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=D+'model.int8.onnx',tokens=D+'tokens.txt',num_threads=1,use_itn=False,language=L)
from scipy.signal import resample_poly
def hear(a):
    b=resample_poly(a,2,3).astype('float32');out=''
    # the checker is best on pieces under 25 s; cut at quiet spots
    i=0
    while i<len(b):
        j=min(len(b),i+20*16000)
        if j<len(b):
            w=np.array([np.abs(b[q:q+3200]).mean() for q in range(j-6*16000,j,1600)]);j=j-6*16000+int(w.argmin())*1600+1600
        s=asr.create_stream();s.accept_waveform(16000,b[i:j]);asr.decode_stream(s);out+=' '+s.result.text;i=j
    return out
if L=='en':
    k=Kokoro.from_session(rt.InferenceSession('kokoro-v1.0.onnx',so),'voices-v1.0.bin')
    say=lambda t:re.sub(r'\bLORD\b','Lord',t).replace('’s','’s')
    from kokoro_onnx.tokenizer import Tokenizer
    tk=Tokenizer()
    PH={'ᵻli':'ˈiːlaɪ','zˈækiːəs':'zækˈiːəs','lˈɛvaɪt':'lˈiːvaɪt','mˈæɡdeɪlˌiːn':'mˈæɡdəlˌiːn','mˈoʊsᵻz':'mˈoʊzᵻz','ˈɪsɹeɪlˌaɪts':'ˈɪzɹiəlˌaɪts','dˈɛɹɪəs':'dəɹˈaɪəs','jˈuːs ɪt':'jˈuːz ɪt'}
    def phon(t):
        p=tk.phonemize(say(t),'en-us')
        for a,b in PH.items(): p=re.sub(r'(?<![a-zɐ-ʒˈˌː])'+a,b,p)
        return p
    make=lambda t,sp:k.create(phon(t),voice='af_heart',speed=sp,is_phonemes=True)
    norm=lambda t:re.sub(r"[^a-z ]",'',t.lower().replace('’','').replace("'",'').replace('—',' ').replace('-',' ')).split()
else:
    from misaki import zh;from opencc import OpenCC;from pypinyin import lazy_pinyin
    k=Kokoro.from_session(rt.InferenceSession('kokoro-v1.1-zh.onnx',so),'voices-v1.1-zh.bin',vocab_config='config-zh.json')
    cc=OpenCC('t2s');g=zh.ZHG2P(version='1.1')
    def say(t):
        t=cc.convert(t)
        for a,b in {'祂':'他','祢':'你','牠':'它','甚么':'什么','妳':'你','「':'','」':'','『':'','』':'','……':'，','：':'，'}.items(): t=t.replace(a,b)
        return re.sub('，+','，',t)
    make=lambda t,sp:k.create(g(say(t))[0],voice='zf_001',speed=sp,is_phonemes=True)
    norm=lambda t:lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]','',cc.convert(say(t))))
log=open(f'log_{L}.jsonl','a')
for key,lang,text in json.load(open('lines.json')):
    f=f'out/{key}.mp3'
    if lang!=L or os.path.exists(f): continue
    best=None
    for sp in ((.92,.88,.96) if len(text)>14 else (.92,.82,.75,.86)):
        a,r=make(text,sp);h=hear(a);A,B=norm(text),norm(h)
        score=difflib.SequenceMatcher(None,A,B,autojunk=False).ratio()
        if best is None or score>best[0]: best=(score,a,h,sp)
        if score>=.95: break
    s,a,h,sp=best
    nz=np.where(np.abs(a)>.01)[0];a=a[max(0,nz[0]-1200):nz[-1]+2400]
    a=np.concatenate([a*(.89/np.abs(a).max()),np.zeros(6000)]).astype('float32')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-af','loudnorm=I=-18:TP=-2:LRA=9','-ar','24000','-c:a','libmp3lame','-b:a','48k',f],input=a.tobytes(),check=True)
    log.write(json.dumps([key,round(s,3),round(len(a)/24000,1),text,h],ensure_ascii=False)+'\n');log.flush()
