const demos = {
  autoservice: {
    workers: ['Илья', 'Максим', 'Роман'],
    services: [
      ['Диагностика', 60, ['Илья', 'Максим']],
      ['Замена масла', 45, ['Илья', 'Роман']],
      ['Проверка тормозов', 90, ['Максим', 'Роман']]
    ],
    times: ['09:00', '11:00', '13:00', '15:00', '17:00']
  },
  velvet: {
    workers: ['Алина', 'Вероника', 'Дарья'],
    services: [
      ['Маникюр + гель-лак', 90, ['Алина', 'Вероника']],
      ['Маникюр без покрытия', 45, ['Алина', 'Вероника']],
      ['Наращивание', 120, ['Алина']],
      ['Педикюр + гель-лак', 90, ['Дарья']],
      ['SPA-педикюр', 60, ['Дарья']],
      ['Маникюр + педикюр', 120, ['Дарья', 'Алина']]
    ],
    times: ['10:00', '12:00', '14:30', '17:00', '19:00']
  }
};

const root = document.querySelector('[data-booking]');
const demo = demos[root.dataset.booking];
const key = 'ctrls-booking-v1-' + root.dataset.booking;
const form = root.querySelector('form');
const { service, worker, date, slot, shade } = form.elements;
const submit = form.querySelector('button');
const adminWorker = root.querySelector('[data-admin-worker]');
const adminDate = root.querySelector('[data-admin-date]');
const schedule = root.querySelector('[data-schedule]');
const status = root.querySelector('[role="status"]');
const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow', weekday: 'short', day: 'numeric', month: 'long'
});
const dayParts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' });

function fill(select, values, placeholder) {
  const previous = select.value;
  select.replaceChildren();
  if (placeholder) select.add(new Option(placeholder, ''));
  for (const [value, label] of values) select.add(new Option(label, value));
  if (values.some(([value]) => value === previous)) select.value = previous;
}

function days() {
  const today = new Date(dayParts.format(new Date()) + 'T12:00:00+03:00');
  return Array.from({ length: 14 }, (_, offset) => {
    const day = new Date(today.getTime() + offset * 86400000);
    return [dayParts.format(day), dateFormat.format(day)];
  });
}

function read() {
  return JSON.parse(localStorage.getItem(key)) || {};
}

function slotKey(day, person, time) {
  return [day, person, time].join('|');
}

function future(day, time) {
  return new Date(day + 'T' + time + ':00+03:00') > new Date();
}

function render() {
  let records;
  try {
    records = read();
  } catch {
    status.textContent = 'Хранилище браузера недоступно. Демо не может показать расписание.';
    submit.disabled = true;
    schedule.replaceChildren();
    return;
  }

  const allowed = demo.services.find(([name]) => name === service.value)[2];
  fill(worker, allowed.map(name => [name, name]));
  const calendar = days();
  fill(date, calendar);
  fill(adminDate, calendar);

  const available = demo.times.filter(time => future(date.value, time)
    && !records[slotKey(date.value, worker.value, time)]);
  fill(slot, available.map(time => [time, time]), available.length ? 'Выберите время' : 'Свободных окон нет');
  submit.disabled = !slot.value;

  const focusedTime = schedule.contains(document.activeElement) && document.activeElement.dataset.time;
  schedule.replaceChildren();
  for (const time of demo.times) {
    const row = document.createElement('li');
    const label = document.createElement('span');
    const button = document.createElement('button');
    const record = records[slotKey(adminDate.value, adminWorker.value, time)];
    const upcoming = future(adminDate.value, time);
    const state = record?.service ? 'Заявка — ' + record.service + (record.shade ? ', ' + record.shade : '')
      : record ? 'Закрыто' : upcoming ? 'Свободно' : 'Время прошло';
    label.textContent = time + ' · ' + state;
    button.type = 'button';
    button.dataset.time = time;
    button.textContent = record?.service ? 'Отменить' : record ? 'Открыть' : 'Закрыть';
    button.setAttribute('aria-label', button.textContent + ' окно ' + time);
    button.disabled = !upcoming && !record?.service;
    row.append(label, button);
    schedule.append(row);
    if (focusedTime === time && !button.disabled) button.focus();
  }
}

async function update(change) {
  function commit() {
    const records = read();
    const message = change(records);
    localStorage.setItem(key, JSON.stringify(records));
    return message;
  }
  try {
    status.textContent = navigator.locks ? await navigator.locks.request(key, commit) : commit();
  } catch {
    status.textContent = 'Изменение не сохранено. Проверьте доступ к хранилищу браузера и повторите.';
  }
  render();
}

fill(service, demo.services.map(([name, length]) => [name, name + ' · ' + length + ' мин']));
fill(adminWorker, demo.workers.map(name => [name, name]));
const calendar = days();
fill(date, calendar);
fill(adminDate, calendar);
const firstDayWithFutureTimes = calendar.find(([day]) => demo.times.some(time => future(day, time)));
if (firstDayWithFutureTimes) {
  date.value = firstDayWithFutureTimes[0];
  adminDate.value = date.value;
}
form.addEventListener('change', render);
adminDate.addEventListener('change', render);
adminWorker.addEventListener('change', render);
form.addEventListener('submit', event => {
  event.preventDefault();
  const key = slotKey(date.value, worker.value, slot.value);
  const time = slot.value;
  const day = date.value;
  const person = worker.value;
  const selectedService = service.value;
  const selectedShade = shade?.value;
  update(records => {
    if (!demo.times.includes(time) || !future(day, time) || records[key]) {
      return 'Это окно уже недоступно. Выберите другое.';
    }
    records[key] = { service: selectedService, shade: selectedShade };
    adminDate.value = day;
    adminWorker.value = person;
    return 'Демо-заявка сохранена: ' + selectedService + ', ' + person + ', '
      + dateFormat.format(new Date(day + 'T12:00:00+03:00')) + ' в ' + time + '.';
  });
});

schedule.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { time } = button.dataset;
  const day = adminDate.value;
  const key = slotKey(day, adminWorker.value, time);
  const displayedAction = button.textContent;
  update(records => {
    const record = records[key];
    const action = record?.service ? 'Отменить' : record ? 'Открыть' : 'Закрыть';
    if (displayedAction !== action) return 'Окно изменилось. Проверьте расписание.';
    if (record?.service || (record && future(day, time))) {
      delete records[key];
      return record.service ? 'Демо-заявка отменена.' : 'Окно открыто.';
    }
    if (!future(day, time)) return 'Время окна уже прошло.';
    records[key] = { closed: true };
    return 'Окно закрыто.';
  });
});

root.addEventListener('booking-worker', event => {
  if (!demo.workers.includes(event.detail)) return;
  if (!demo.services.find(([name]) => name === service.value)[2].includes(event.detail)) {
    service.value = demo.services.find(([, , workers]) => workers.includes(event.detail))[0];
    render();
  }
  worker.value = event.detail;
  render();
});
root.addEventListener('booking-shade', event => {
  if (shade) shade.value = event.detail;
});
addEventListener('storage', event => {
  if (event.key === key || event.key === null) render();
});
addEventListener('focus', render);
render();
