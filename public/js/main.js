// Kavin Magazine - 前端交互脚本

(function () {
  'use strict';

  // Flash 消息 3 秒后淡出
  document.querySelectorAll('.flash').forEach(el => {
    setTimeout(() => {
      el.style.transition = 'opacity .5s, transform .5s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-10px)';
      setTimeout(() => el.remove(), 500);
    }, 3000);
  });

  // 文章卡进场动画
  const cards = document.querySelectorAll('.post-card, .project-card');
  if ('IntersectionObserver' in window && cards.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.style.transition = 'opacity .6s ease, transform .6s ease';
          e.target.style.opacity = '1';
          e.target.style.transform = 'translateY(0)';
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });
    cards.forEach((c, i) => {
      c.style.opacity = '0';
      c.style.transform = 'translateY(20px)';
      c.style.transitionDelay = (i % 6) * 60 + 'ms';
      io.observe(c);
    });
  }

  // 阅读进度条（仅文章详情页）
  const articleBody = document.querySelector('.article-body');
  if (articleBody) {
    const bar = document.createElement('div');
    bar.style.cssText = `
      position: fixed; top: 0; left: 0; height: 3px;
      background: var(--color-accent, #b8412c);
      z-index: 999; width: 0; transition: width .1s linear;
    `;
    document.body.appendChild(bar);
    window.addEventListener('scroll', () => {
      const rect = articleBody.getBoundingClientRect();
      const total = articleBody.offsetHeight - window.innerHeight + rect.top + window.scrollY;
      const scrolled = window.scrollY - (rect.top + window.scrollY - 100);
      const ratio = Math.max(0, Math.min(1, scrolled / total));
      bar.style.width = (ratio * 100) + '%';
    });
  }

  // 编辑器：Tab 缩进支持
  const editor = document.querySelector('textarea[name="content"]');
  if (editor) {
    editor.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        editor.value = editor.value.slice(0, start) + '  ' + editor.value.slice(end);
        editor.selectionStart = editor.selectionEnd = start + 2;
      }
    });
  }

  // 当前年份注入页脚（如有 .current-year 元素）
  document.querySelectorAll('.current-year').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  console.log('%cKavin Magazine', 'font: 700 24px Georgia; color: #b8412c;');
  console.log('%cLive With Kindness.', 'font-style: italic; color: #c9a961;');
})();
