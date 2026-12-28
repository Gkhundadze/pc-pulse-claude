import { h, icon } from './format.js';
import { T } from './i18n.js';
import { LESSONS_BY_FILE, PROJECTS_BY_FILE, SECTIONS_BY_LESSON } from '../data/worlds.js';

// Embedded offline reader for Frontend Academy's 69 lessons (with all 111 widgets, runnable code sandboxes,
// 58 Georgian audio-mentors, 10 3D videos) and 7 live practice projects via Electron's academy:// protocol.
export class LessonDrawer {
  constructor(el, { onPickAcademy }) {
    this.el = el;
    this.onPickAcademy = onPickAcademy;
    this.available = false;
    this.wide = false;
    this.current = null;
    this.build();

    window.addEventListener('message', e => {
      if (e.data?.type === 'academy-loaded' && e.data.file) {
        const l = LESSONS_BY_FILE.get(e.data.file);
        if (l) this.updateHeader(l.t, e.data.file, false);
      }
    });
  }

  build() {
    this.titleEl = h('h3', {});
    this.badgeEl = h('small', {});
    this.secSelect = h('select', { class: 'drawer-select', onchange: () => this.jumpSection(this.secSelect.value) });
    this.wideBtn = h('button', { class: 'icon-btn', onclick: () => this.toggleWide() }, icon('full'));
    this.closeBtn = h('button', { class: 'icon-btn', onclick: () => this.close() }, icon('close'));
    this.frame = h('iframe', { id: 'drawer-frame', title: 'Frontend Academy Lesson' });
    this.missingBox = h('div', { class: 'drawer-missing', hidden: true },
      h('p', {}),
      h('button', { class: 'cta-btn', onclick: () => this.onPickAcademy() }),
    );
    this.shell = h('div', { class: 'drawer-shell' },
      h('header', { class: 'drawer-head' },
        h('div', { class: 'drawer-title' }, this.titleEl, this.badgeEl),
        this.secSelect,
        this.wideBtn,
        this.closeBtn,
      ),
      h('div', { class: 'drawer-body' }, this.frame, this.missingBox),
    );
    this.el.replaceChildren(this.shell);
    this.el.addEventListener('click', e => { if (e.target === this.el) this.close(); });
    this.refreshStrings();
  }

  refreshStrings() {
    this.wideBtn.title = this.wide ? T.drawerRestore : T.drawerFullscreen;
    this.closeBtn.title = `${T.close} (Esc)`;
    this.missingBox.children[0].textContent = T.drawerMissing;
    this.missingBox.children[1].textContent = T.drawerPickBtn;
  }

  setAvailable(ok) {
    this.available = !!ok;
    if (!this.el.hidden && this.current && ok) this.loadCurrent();
  }

  isOpen() { return !this.el.hidden; }

  toggleWide() {
    this.wide = !this.wide;
    this.shell.classList.toggle('wide', this.wide);
    this.refreshStrings();
  }

  openLesson(file, hash = '') {
    const l = LESSONS_BY_FILE.get(file);
    this.current = { kind: 'lesson', file, hash };
    this.updateHeader(l?.t ?? file, file, false);
    this.show();
  }

  openProject(relPath) {
    const p = PROJECTS_BY_FILE.get(relPath);
    this.current = { kind: 'project', file: relPath, hash: '' };
    this.updateHeader(p?.t ?? relPath, relPath, true);
    this.show();
  }

  updateHeader(title, file, isProject) {
    this.titleEl.textContent = title;
    const l = !isProject ? LESSONS_BY_FILE.get(file) : null;
    const meta = l ? [
      T.sections(l.sc),
      l.w ? T.widgets(l.w) : null,
      l.tc ? T.tutors(l.tc) : null,
      l.vc ? T.videos(l.vc) : null,
    ].filter(Boolean).join(' · ') : 'Frontend Academy Project';
    this.badgeEl.textContent = meta;

    const secs = !isProject ? (SECTIONS_BY_LESSON.get(file) ?? []) : [];
    this.secSelect.hidden = secs.length === 0;
    if (secs.length) {
      this.secSelect.replaceChildren(
        h('option', { value: '' }, T.drawerJump),
        ...secs.map(s => h('option', { value: s.id }, (s.l === 3 ? '  · ' : '') + s.t)),
      );
    }
  }

  jumpSection(id) {
    if (!id || !this.current || this.current.kind !== 'lesson') return;
    this.current.hash = id;
    this.loadCurrent();
  }

  show() {
    this.el.hidden = false;
    this.loadCurrent();
  }

  loadCurrent() {
    if (!this.available) {
      this.frame.hidden = true;
      this.missingBox.hidden = false;
      return;
    }
    this.frame.hidden = false;
    this.missingBox.hidden = true;
    if (this.current.kind === 'lesson') {
      const hPart = this.current.hash ? `#${this.current.hash}` : '';
      this.frame.src = `academy://app/docs/${this.current.file}?embed=1${hPart}`;
    } else {
      this.frame.src = `academy://app/${this.current.file}`;
    }
  }

  close() {
    this.el.hidden = true;
    this.frame.src = 'about:blank';
  }
}
