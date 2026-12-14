export class Overlay {
  constructor() {
    this.title = document.querySelector('[data-ui="title"]');
    this.caption = document.querySelector('[data-ui="caption"]');
    this.card = document.querySelector('[data-ui="card"]');
    this.progress = document.querySelector('[data-ui="progress"]');
    this.progressTrack = this.progress?.parentElement || null;
    this.loader = document.getElementById('loader');

    document.getElementById('replay').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  update(state) {
    const { ui } = state;
    this.title.style.opacity = ui.title.toFixed(3);
    this.title.style.transform = `translateY(${((1 - ui.title) * -18).toFixed(1)}px)`;
    this.caption.style.opacity = ui.caption.toFixed(3);
    this.card.style.opacity = ui.card.toFixed(3);
    this.card.style.transform = `translateX(-50%) translateY(${((1 - ui.card) * 26).toFixed(1)}px)`;
    this.card.style.visibility = ui.card > 0.01 ? 'visible' : 'hidden';
    this.card.style.pointerEvents = ui.card > 0.55 ? 'auto' : 'none';
    this.progress.style.transform = `scaleY(${state.p.toFixed(4)})`;
    if (this.progressTrack) this.progressTrack.style.setProperty('--p', state.p.toFixed(4));
  }

  hideLoader() {
    if (!this.loader) return;
    this.loader.classList.add('hide');
    setTimeout(() => this.loader?.remove(), 1600);
  }
}
