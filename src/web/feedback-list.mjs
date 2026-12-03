import { markColor } from './markup.mjs';
import { targetMarks } from '../core/review.mjs';
import { t, formatDate } from './i18n.mjs';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

export function fillPartDetails(details, names) {
  details.hidden = !names.length;
  if (!names.length) { details.open = false; details.replaceChildren(); return; }
  const summary = node('summary', '', t('Parts ({count})', {count: names.length}));
  const list = node('ul');
  list.append(...names.map(name => node('li', '', name)));
  details.replaceChildren(summary, list);
}

export function commentCard(comment, { label, partNames, outcome, selected, editor, visible, onToggle, button, onSelect, onEdit, onDelete, onSave, onCancel, onCapture, drawingIndex, onEditInput }) {
  const item = node('li', 'comment-card');
  item.dataset.commentId = comment.id;
  item.classList.toggle('is-selected', selected);
  const details = node('span', 'comment-content');
  const context = node('small', 'comment-context', label);
  const marks = targetMarks(comment.target);
  const colored = marks.find(mark => mark.kind === 'point' || mark.kind === 'region');
  if (colored) {
    const icon = addIcon(node('span', 'comment-mark-icon'), colored.kind);
    icon.setAttribute('aria-hidden', 'true');
    icon.style.color = markColor(comment.markHue);
    context.prepend(icon);
  }
  details.append(context, node('span', 'comment-text', comment.text));
  const jump = button('', () => onSelect(), selected);
  jump.className = 'comment-open';
  jump.title = comment.target.kind === 'region' ? t('Show region') : t('Show comment view');
  if (comment.capture) {
    const image = node('img', 'comment-preview');
    image.src = `/assets/${comment.capture}`;
    image.alt = '';
    image.loading = 'lazy';
    jump.append(image);
  }
  jump.append(details);
  item.append(jump);
  if (partNames.length) {
    const parts = node('details', 'context-parts');
    fillPartDetails(parts, partNames);
    item.append(parts);
  }
  if (onToggle) {
    const label = t(visible ? 'Hide annotations' : 'Show annotations');
    const eye = addIcon(button('', onToggle, visible), visible ? 'eye' : 'eyeOff');
    eye.classList.add('annotation-eye');
    eye.title = label;
    eye.setAttribute('aria-label', label + ' · ' + comment.text);
    item.append(eye);
  }
  if (comment.capture) {
    const views = node('div', 'comment-views');
    if (comment.drawingViews?.length) {
      views.setAttribute('role', 'group');
      views.setAttribute('aria-label', t('Drawing views'));
      for (let index = 0; index <= comment.drawingViews.length; index++) {
        const view = button(String(index + 1), () => onSelect(index), selected && drawingIndex === index);
        const label = t('Drawing view {number}', { number: index + 1 });
        view.setAttribute('aria-label', label);
        view.title = label;
        view.dataset.index = index;
        view.className = 'comment-drawing-view';
        views.append(view);
      }
    }
    const capture = button(t('View capture'), onCapture);
    capture.className = 'comment-capture quiet-button';
    views.append(capture);
    item.append(views);
  }
  if (outcome) {
    const status = { applied: t('Applied'), pending: t('Pending'), 'needs-clarification': t('Needs clarification') }[outcome.status];
    item.append(node('small', 'comment-outcome', `${t('{status} in v{version}', { status, version: outcome.version })}${outcome.note ? ` · ${outcome.note}` : ''}`));
  }
  if (comment.batch) return item;

  const actions = node('div', 'comment-actions');
  if (editor) {
    const input = node('textarea', 'comment-edit');
    input.value = editor.text;
    input.rows = 3;
    input.maxLength = 4000;
    input.setAttribute('aria-label', t('Edit comment text'));
    const apply = addIcon(button(t('Save changes'), onSave), 'check');
    apply.disabled = !editor.text.trim();
    input.addEventListener('input', () => {
      editor.text = input.value;
      onEditInput?.();
      apply.disabled = !input.value.trim();
    });
    input.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel();
      } else if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        apply.click();
      }
    });
    actions.append(button(t('Cancel'), onCancel), apply);
    item.append(node('small', 'secondary', t('Edit the text or use Draw to adjust the sketch.')), input, actions);
    return item;
  }
  const remove = addIcon(button(t('Delete'), () => onDelete(comment)), 'delete');
  remove.classList.add('remove-button');
  actions.append(addIcon(button(t(comment.drawing ? 'Edit comment and drawing' : 'Edit'), () => onEdit(comment)), 'edit'), remove);
  item.append(actions);
  return item;
}

export function sentRound(batch, { comments, renderCard, replacement, previous, button, onCopy }) {
  const item = node('li', 'sent-round');
  const label = t('Submitted {date}', { date: formatDate(batch.created) });
  const head = node('header', 'round-header');
  const title = node('div', 'round-title');
  title.append(node('strong', '', label));
  if (replacement) title.append(node('small', '', t('Replaced')));
  else if (batch.replaces) title.append(node('small', '', previous ? t('Revises the submission from {date}', { date: formatDate(previous.created) }) : t('Revision')));
  else if (batch.additionalTo) title.append(node('small', '', t('Additional feedback')));
  head.append(title);

  const list = node('ol', 'round-comments');
  list.append(...comments.map(renderCard));
  if (replacement) {
    const history = node('details', 'round-history');
    history.append(node('summary', '', `${t('View original')} · ${comments.length}`), list);
    item.append(head, history);
    return item;
  }

  const actions = node('div', 'round-actions');
  actions.append(addIcon(button(t('Copy feedback'), () => onCopy(batch)), 'copy'));
  item.append(head, actions, list);
  if (!comments.length) item.append(node('p', 'empty-round secondary', t('Comments withdrawn.')));
  return item;
}
import { addIcon } from './icons.mjs';
