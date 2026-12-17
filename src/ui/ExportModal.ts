import type { ProjectState } from '../types/editor';
import type { VideoCompositor } from '../engine/Compositor';
import { computeProjectDuration, exportProject, saveExportedBlob } from '../engine/Exporter';
import { exportPortableProjectJson } from '../engine/ProjectStore';

export function openExportModal(
  project: ProjectState,
  compositor: VideoCompositor,
  currentTime: number,
  onToast: (msg: string) => void
): void {
  const existing = document.getElementById('cc-export-backdrop');
  if (existing) existing.remove();

  const dur = computeProjectDuration(project);
  const abortSignal = { cancelled: false };

  const backdrop = document.createElement('div');
  backdrop.id = 'cc-export-backdrop';
  backdrop.className = 'cc-modal-backdrop';

  backdrop.innerHTML = `
    <div class="cc-modal cc-export-modal" role="dialog" aria-modal="true">
      <div class="cc-modal-head">
        <div>
          <h2>Videoyu Dışa Aktar</h2>
          <p>${project.meta.name} · ${dur.toFixed(1)} sn · ${project.meta.aspectRatio}</p>
        </div>
        <button type="button" class="cc-icon-btn" id="cc-exp-close">✕</button>
      </div>

      <div class="cc-export-body">
        <div class="cc-form-grid">
          <label class="cc-field">
            <span>Çıktı Formatı</span>
            <select id="cc-exp-format">
              <option value="mp4">MP4 Video (H.264 + AAC · Önerilen)</option>
              <option value="webm">WebM Video (Yüksek Uyumluluk)</option>
              <option value="wav">Sadece Ses (WAV Kayıpsız)</option>
              <option value="png">Geçerli Kare Kapak (PNG)</option>
              <option value="srt">Altyazı Dosyası (.SRT)</option>
              <option value="project">Taşınabilir Proje (.cutcraft.json)</option>
            </select>
          </label>

          <label class="cc-field">
            <span>Çözünürlük</span>
            <select id="cc-exp-res">
              <option value="480p" ${project.meta.resolution === '480p' ? 'selected' : ''}>480p (Hızlı Paylaşım)</option>
              <option value="720p" ${project.meta.resolution === '720p' ? 'selected' : ''}>720p HD</option>
              <option value="1080p" ${project.meta.resolution === '1080p' ? 'selected' : ''}>1080p Full HD</option>
              <option value="2k" ${project.meta.resolution === '2k' ? 'selected' : ''}>2K QHD</option>
              <option value="4k" ${project.meta.resolution === '4k' ? 'selected' : ''}>4K Ultra HD</option>
            </select>
          </label>

          <label class="cc-field">
            <span>Kare Hızı (FPS)</span>
            <select id="cc-exp-fps">
              <option value="24" ${project.meta.fps === 24 ? 'selected' : ''}>24 FPS (Sinema)</option>
              <option value="30" ${project.meta.fps === 30 ? 'selected' : ''}>30 FPS (Standart)</option>
              <option value="50" ${project.meta.fps === 50 ? 'selected' : ''}>50 FPS</option>
              <option value="60" ${project.meta.fps === 60 ? 'selected' : ''}>60 FPS (Akıcı)</option>
            </select>
          </label>

          <label class="cc-field">
            <span>Bit Hızı (Mbps)</span>
            <select id="cc-exp-br">
              <option value="4">4 Mbps (Hafif)</option>
              <option value="8" selected>8 Mbps (Yüksek)</option>
              <option value="16">16 Mbps (Pro)</option>
              <option value="28">28 Mbps (Master)</option>
            </select>
          </label>
        </div>

        <div class="cc-export-estimate" id="cc-exp-est"></div>

        <div class="cc-export-progress hidden" id="cc-exp-prog-wrap">
          <div class="cc-prog-row">
            <span id="cc-exp-stage">Hazırlanıyor...</span>
            <strong id="cc-exp-pct">0%</strong>
          </div>
          <div class="cc-prog-track"><div class="cc-prog-fill" id="cc-exp-fill" style="width:0%"></div></div>
          <div class="cc-prog-eta" id="cc-exp-eta"></div>
        </div>
      </div>

      <div class="cc-modal-foot">
        <button type="button" class="cc-btn cc-btn-ghost" id="cc-exp-cancel">İptal</button>
        <button type="button" class="cc-btn cc-btn-primary" id="cc-exp-start">Cihaza Kaydet & Dışa Aktar</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const fmtEl = backdrop.querySelector('#cc-exp-format') as HTMLSelectElement;
  const resEl = backdrop.querySelector('#cc-exp-res') as HTMLSelectElement;
  const fpsEl = backdrop.querySelector('#cc-exp-fps') as HTMLSelectElement;
  const brEl = backdrop.querySelector('#cc-exp-br') as HTMLSelectElement;
  const estEl = backdrop.querySelector('#cc-exp-est') as HTMLDivElement;
  const progWrap = backdrop.querySelector('#cc-exp-prog-wrap') as HTMLDivElement;
  const stageEl = backdrop.querySelector('#cc-exp-stage') as HTMLSpanElement;
  const pctEl = backdrop.querySelector('#cc-exp-pct') as HTMLElement;
  const fillEl = backdrop.querySelector('#cc-exp-fill') as HTMLDivElement;
  const etaEl = backdrop.querySelector('#cc-exp-eta') as HTMLDivElement;
  const startBtn = backdrop.querySelector('#cc-exp-start') as HTMLButtonElement;

  const updateEstimate = () => {
    const br = Number(brEl.value || 8);
    const estMb = Math.max(0.2, (dur * br) / 8).toFixed(1);
    estEl.textContent =
      fmtEl.value === 'mp4' || fmtEl.value === 'webm'
        ? `Tahmini Dosya Boyutu: ~${estMb} MB · Cihazınızda %100 yerel işlenir`
        : 'Anında cihaz belleğinde oluşturulur ve kaydedilir.';
  };
  updateEstimate();
  [fmtEl, resEl, fpsEl, brEl].forEach((el) => el.addEventListener('change', updateEstimate));

  const close = () => {
    abortSignal.cancelled = true;
    backdrop.remove();
  };
  backdrop.querySelector('#cc-exp-close')?.addEventListener('click', close);
  backdrop.querySelector('#cc-exp-cancel')?.addEventListener('click', close);

  startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    progWrap.classList.remove('hidden');
    abortSignal.cancelled = false;

    try {
      if (fmtEl.value === 'project') {
        const blob = await exportPortableProjectJson(project);
        const safeName = (project.meta.name || 'cutcraft_proje').replace(/[^\w-]+/g, '_');
        await saveExportedBlob(blob, `${safeName}.cutcraft.json`, 'application/json', true);
        onToast('Taşınabilir proje dosyası kaydedildi!');
        close();
        return;
      }

      const result = await exportProject(project, compositor, {
        format: fmtEl.value as 'mp4' | 'webm' | 'wav' | 'png' | 'srt',
        resolution: resEl.value as '480p' | '720p' | '1080p' | '2k' | '4k',
        fps: Number(fpsEl.value || 30) as 24 | 30 | 50 | 60,
        bitrateMbps: Number(brEl.value || 8),
        currentTime,
        abortSignal,
        onProgress: (pct, stage, eta) => {
          stageEl.textContent = stage;
          pctEl.textContent = `${pct}%`;
          fillEl.style.width = `${pct}%`;
          etaEl.textContent = eta > 0 ? `Tahmini kalan: ~${eta} sn` : '';
        },
      });

      const saved = await saveExportedBlob(result.blob, result.filename, result.mime, true);
      onToast(
        saved
          ? `Başarıyla kaydedildi: ${result.filename} (${Math.max(1, Math.round(result.blob.size / 1024))} KB)`
          : 'Dışa aktarma iptal edildi.'
      );
      if (saved) close();
    } catch (err) {
      if (String(err).includes('EXPORT_CANCELLED')) {
        onToast('Dışa aktarma iptal edildi');
      } else {
        onToast(`Dışa aktarma hatası: ${err instanceof Error ? err.message : String(err)}`);
      }
      startBtn.disabled = false;
    }
  });
}
