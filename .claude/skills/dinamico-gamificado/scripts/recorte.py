# Recorta a pessoa SO nas faixas declaradas no plano (dados/cuts.json).  Uso: python recorte.py <proj> [dados]
# Rode depois do plano (ele grava cuts.json) e de novo sempre que o corte.mp4 mudar.
# Precisa de placa NVIDIA + torch com CUDA (modelo Robust Video Matting, GPL-3.0, em assets/modelos).
# Sem GPU: use `npx hyperframes remove-background` em cada faixa (bem mais lento) e nomeie cut1.webm, cut2.webm...
import sys, os, json, subprocess, numpy as np, torch
proj = sys.argv[1]
dados = sys.argv[2] if len(sys.argv) > 2 else os.path.join(proj, "dados")
SK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
corte = os.path.join(proj, "assets", "corte.mp4"); W, H = 1080, 1920
import io   # le por bytes: o torch nao abre caminhos com acento no Windows
model = torch.jit.load(io.BytesIO(open(os.path.join(SK, "assets", "modelos", "rvm_mobilenetv3_fp32.torchscript.zip"), "rb").read())).cuda().eval()
for i, (s, d) in enumerate(json.load(open(os.path.join(dados, "cuts.json")))):
    alpha = os.path.join(dados, f"alpha{i + 1}.mp4")
    f0 = round(s * 30); nq = round(d * 30); pre = min(f0, 30)          # ate 1 s de aquecimento para o modelo estabilizar
    rd = subprocess.Popen(["ffmpeg", "-v", "error", "-i", corte, "-vf", f"trim=start_frame={f0 - pre}:end_frame={f0 + nq},setpts=PTS-STARTPTS",
                           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-"], stdout=subprocess.PIPE)
    wr = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                           "-c:v", "libx264", "-crf", "10", "-pix_fmt", "yuv420p", alpha], stdin=subprocess.PIPE)
    rec = [None] * 4; k = 0
    with torch.no_grad():
        while True:
            b = rd.stdout.read(W * H * 3)
            if len(b) < W * H * 3: break
            x = torch.from_numpy(np.frombuffer(b, np.uint8).reshape(H, W, 3).copy()).cuda().permute(2, 0, 1)[None].float() / 255
            fgr, pha, *rec = model(x, *rec, downsample_ratio=0.25)
            if k >= pre: wr.stdin.write((pha[0, 0].clamp(0, 1) * 255).byte().cpu().numpy().tobytes())
            k += 1
    wr.stdin.close(); wr.wait()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", corte, "-i", alpha, "-filter_complex",
                    f"[0:v]trim=start_frame={f0}:end_frame={f0 + nq},setpts=PTS-STARTPTS[c];[1:v]format=gray[a];[c][a]alphamerge", "-an",
                    "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-crf", "30", "-b:v", "0", "-g", "30", "-deadline", "realtime", "-cpu-used", "7", "-row-mt", "1", "-threads", "8",
                    os.path.join(proj, "assets", f"cut{i + 1}.webm")], check=True)
    print(f"cut{i + 1}.webm  inicio {s:.2f} s, {nq} quadros")
