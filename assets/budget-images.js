'use strict';

function makeBudgetImage(model, type) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const width = 900;
  const edge = 56;
  const content = width - edge * 2;
  const font = '"Microsoft YaHei", "PingFang SC", sans-serif';
  const ink = '#142e29';
  const muted = '#4c625b';
  const green = '#17463b';
  const jobs = [];
  let y = 68;

  function text(value, size = 28, color = ink, weight = 400) {
    const style = `${weight} ${size}px ${font}`;
    ctx.font = style;
    let line = '';
    const lines = [];
    for (const char of String(value)) {
      if (char === '\n' || (line && ctx.measureText(line + char).width > content)) {
        lines.push(line);
        line = '';
      }
      if (char !== '\n') line += char;
    }
    lines.push(line);
    const top = y;
    const lineHeight = Math.ceil(size * 1.45);
    jobs.push(() => {
      ctx.font = style;
      ctx.fillStyle = color;
      lines.forEach((part, i) => ctx.fillText(part, edge, top + i * lineHeight));
    });
    y += lines.length * lineHeight;
  }

  function rule() {
    const top = y + 8;
    jobs.push(() => {
      ctx.fillStyle = '#d9dfd4';
      ctx.fillRect(edge, top, content, 2);
    });
    y += 32;
  }

  function qrCode() {
    const qr = qrcode(0, 'M');
    qr.addData(model.toolUrl);
    qr.make();
    const size = qr.getModuleCount();
    const scale = Math.floor(192 / (size + 8));
    const top = y;
    jobs.push(() => {
      ctx.fillStyle = '#fff';
      ctx.fillRect(edge, top, (size + 8) * scale, (size + 8) * scale);
      ctx.fillStyle = ink;
      for (let row = 0; row < size; row += 1) {
        for (let column = 0; column < size; column += 1) {
          if (qr.isDark(row, column)) ctx.fillRect(edge + (column + 4) * scale, top + (row + 4) * scale, scale, scale);
        }
      }
    });
    y += (size + 8) * scale + 12;
    text(model.publicPage ? '扫码打开计算器 · 可在工具页关注公众号' : '扫码查看项目 · 可在工具页关注公众号', 23, muted);
  }

  text(type === 'poster' ? '人生预算 · 我的测算结果' : '人生预算 · 支出清单', 28, muted, 700);
  text(`${model.mode} · ${model.period}`, 24, muted);
  y += 18;
  if (type === 'poster') {
    const artTop = y;
    const level = model.band ? [0, 0.8, 1, 1.2].indexOf(model.band[0]) : 2;
    jobs.push(() => {
      ctx.save();
      ctx.translate(edge, artTop);
      ctx.fillStyle = ['#f9ddbf','#f8eab8','#dfedcf','#c8ece0'][level];
      ctx.fillRect(0, 0, content, 200);
      ctx.fillStyle = '#f1ad42';
      ctx.beginPath();
      ctx.arc(580, 130 - level * 26, 40, 0, 2 * Math.PI);
      ctx.fill();
      for (const [offset, color] of [[-36,'#7eaf90'],[0,green]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 155 + offset);
        ctx.bezierCurveTo(260, 40 + offset, 350, 255 + offset, content, 130 + offset);
        ctx.lineTo(content, 200);
        ctx.lineTo(0, 200);
        ctx.fill();
      }
      ctx.restore();
    });
    y += 227;
    text(model.band?.[1] || '人生总开销', 64, green, 700);
    if (model.band) {
      text(`覆盖率 ${model.band[3]}`, 30, green, 700);
      text(model.band[2], 28, muted);
    } else {
      text(model.average, 28, muted);
      if (model.top.length) text(`开销最大的一项是${model.top[0].title}`, 28, muted);
    }
    rule();
    text('预计累计支出', 27, muted);
    text(model.total, 54, green, 700);
    if (model.top.length) {
      rule();
      text('主要支出', 32, green, 700);
      for (const category of model.top) text(`${category.title}  ${money(category.total)}`, 29);
    }
    rule();
    qrCode();
  } else {
    text(`累计支出  ${model.total}`, 47, green, 700);
    for (const assumption of model.assumptions) text(assumption, 24, muted);
    for (const section of model.sections) {
      rule();
      text(`${section.title}  ${section.total}`, 32, green, 700);
      if (section.settings.length) text(section.settings.join(' · '), 23, muted);
      if (!section.rows.length) text('本方案未计入明细', 23, muted);
      for (const [title, total, details] of section.rows) {
        y += 9;
        text(`${title}  ${total}`, 27, ink, 700);
        if (details) text(details, 22, muted);
      }
    }
  }
  y += 12;
  text('按示例预算及个人调整估算 · 2025年人民币购买力', 22, muted);
  const height = y + edge;
  const scale = Math.min(1, 14500 / height, Math.sqrt(12000000 / (width * height)));
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#f5f4ec';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#17463b';
  ctx.fillRect(0, 0, width, 17);
  ctx.textBaseline = 'top';
  jobs.forEach(draw => draw());
  return canvas.toDataURL('image/png');
}
