const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function makeSvg(viewBox, size, className = '') {
  const svg = el('svg', {
    viewBox,
    width: size,
    height: size,
    'aria-hidden': 'true',
  });
  if (className) svg.setAttribute('class', className);
  return svg;
}

export function createSprite(kind, size = 24, className = '') {
  const svg = makeSvg('0 0 16 16', size, className);
  const rect = (x, y, w, h, fill) => svg.append(el('rect', { x, y, width: w, height: h, fill }));

  switch (kind) {
    case 'bauble-red':
      rect(6, 1, 4, 2, '#ffd94a');
      rect(4, 3, 8, 10, '#ff3355');
      rect(3, 5, 10, 6, '#ff3355');
      rect(5, 5, 2, 2, '#ffb3c1');
      break;
    case 'star-gold':
    case 'star':
      svg.append(el('polygon', {
        points: '8,1 10,6 15,6 11,9 12,15 8,12 4,15 5,9 1,6 6,6',
        fill: '#ffd94a',
      }));
      break;
    case 'candy':
      rect(4, 6, 8, 4, '#ff5f85');
      rect(2, 5, 2, 6, '#ffffff');
      rect(12, 5, 2, 6, '#ffffff');
      rect(6, 6, 2, 4, '#ffffff');
      rect(9, 6, 2, 4, '#ffffff');
      break;
    case 'bell':
      rect(7, 1, 2, 2, '#ffcf40');
      rect(4, 3, 8, 8, '#ffd94a');
      rect(3, 9, 10, 3, '#e0a600');
      rect(6, 12, 4, 2, '#fff6d6');
      break;
    case 'flake':
      rect(7, 1, 2, 14, '#7be8ff');
      rect(1, 7, 14, 2, '#7be8ff');
      rect(3, 3, 2, 2, '#d8f9ff');
      rect(11, 3, 2, 2, '#d8f9ff');
      rect(3, 11, 2, 2, '#d8f9ff');
      rect(11, 11, 2, 2, '#d8f9ff');
      break;
    case 'heart':
      rect(2, 4, 5, 4, '#39ff9c');
      rect(9, 4, 5, 4, '#39ff9c');
      rect(3, 7, 10, 3, '#39ff9c');
      rect(5, 10, 6, 2, '#39ff9c');
      rect(7, 12, 2, 2, '#39ff9c');
      break;
    case 'bow':
      rect(2, 5, 5, 5, '#ff445f');
      rect(9, 5, 5, 5, '#ff445f');
      rect(6, 6, 4, 3, '#ffd94a');
      rect(4, 10, 2, 4, '#ff445f');
      rect(10, 10, 2, 4, '#ff445f');
      break;
    case 'gift':
      rect(2, 5, 12, 9, '#d62849');
      rect(7, 5, 2, 9, '#ffd94a');
      rect(2, 8, 12, 2, '#ffd94a');
      rect(4, 3, 3, 2, '#ffd94a');
      rect(9, 3, 3, 2, '#ffd94a');
      break;
    case 'santa':
      rect(3, 3, 10, 3, '#d62849');
      rect(2, 5, 12, 2, '#ffffff');
      rect(4, 7, 8, 4, '#ffd2b0');
      rect(5, 8, 2, 1, '#111521');
      rect(9, 8, 2, 1, '#111521');
      rect(3, 10, 10, 4, '#ffffff');
      break;
    case 'tree':
      rect(7, 1, 2, 2, '#ffd94a');
      rect(5, 3, 6, 3, '#28a863');
      rect(3, 6, 10, 3, '#1e8e4e');
      rect(2, 9, 12, 3, '#136537');
      rect(6, 12, 4, 3, '#6b3a19');
      break;
    case 'snowman':
      rect(5, 2, 6, 2, '#1c2540');
      rect(4, 4, 8, 1, '#1c2540');
      rect(5, 5, 6, 4, '#f4f8ff');
      rect(6, 6, 1, 1, '#111521');
      rect(9, 6, 1, 1, '#111521');
      rect(7, 7, 3, 1, '#ff7b24');
      rect(4, 9, 8, 5, '#dcebff');
      rect(5, 9, 6, 1, '#d62849');
      break;
    case 'elf':
      rect(4, 2, 8, 3, '#1f9d55');
      rect(3, 4, 10, 1, '#ffd94a');
      rect(4, 5, 8, 5, '#ffd2b0');
      rect(5, 6, 2, 1, '#111521');
      rect(9, 6, 2, 1, '#111521');
      rect(3, 10, 10, 4, '#28a863');
      rect(7, 10, 2, 4, '#d62849');
      break;
    case 'coal':
      rect(4, 4, 8, 8, '#2b3040');
      rect(3, 6, 10, 5, '#1a1e29');
      rect(5, 5, 3, 2, '#5c667f');
      rect(9, 8, 2, 2, '#ff445f');
      break;
    case 'gamepad':
      rect(2, 5, 12, 7, '#6b7280');
      rect(4, 7, 2, 3, '#111521');
      rect(3, 8, 4, 1, '#111521');
      rect(10, 7, 2, 2, '#ff445f');
      rect(12, 8, 2, 2, '#ffd94a');
      break;
    default:
      rect(4, 4, 8, 8, '#ffd94a');
      break;
  }

  return svg;
}
