/* Glovesky — app shell, views and forms.
   Data model, calculations and sync-merge live in core.js (GloveskyCore).
   Runs in three modes:
     server  — page served by the Mac app; records live in its data.json via /api/v1/ui-*
     android — inside the Android WebView; records + sync via window.AndroidBridge
     local   — plain browser fallback; localStorage */
(function () {
  'use strict';

  var C = window.GloveskyCore;
  if (!C) { document.body.textContent = 'Missing core.js'; return; }

  var STORE_KEY = 'drivvo.personal.doc.v1';
  var DEVICE_KEY = 'drivvo.personal.deviceId';

  // ---------- icons (Phosphor Fill, MIT — see web/licenses/Phosphor-MIT.txt) ----------

  var ICONS = {
    dash: '<path d="M240,152v24a16,16,0,0,1-16,16H115.93a4,4,0,0,1-3.24-6.35L174.27,101a8.21,8.21,0,0,0-1.37-11.3,8,8,0,0,0-11.37,1.61l-72,99.06A4,4,0,0,1,86.25,192H32a16,16,0,0,1-16-16V153.13c0-1.79,0-3.57.13-5.33a4,4,0,0,1,4-3.8H48a8,8,0,0,0,8-8.53A8.17,8.17,0,0,0,47.73,128H23.92a4,4,0,0,1-3.87-5c12-43.84,49.66-77.13,95.52-82.28a4,4,0,0,1,4.43,4V72a8,8,0,0,0,8.53,8A8.17,8.17,0,0,0,136,71.73V44.67a4,4,0,0,1,4.43-4A112.18,112.18,0,0,1,236.23,123a4,4,0,0,1-3.88,5H208.27a8.17,8.17,0,0,0-8.25,7.47,8,8,0,0,0,8,8.53h27.92a4,4,0,0,1,4,3.86C240,149.23,240,150.61,240,152Z"/>',
    wrench: '<path d="M232,96a72,72,0,0,1-100.94,66L79,222.22c-.12.14-.26.29-.39.42a32,32,0,0,1-45.26-45.26c.14-.13.28-.27.43-.39L94,124.94a72.07,72.07,0,0,1,83.54-98.78,8,8,0,0,1,3.93,13.19L144,80l5.66,26.35L176,112l40.65-37.52a8,8,0,0,1,13.19,3.93A72.6,72.6,0,0,1,232,96Z"/>',
    receipt: '<path d="M216,40H40A16,16,0,0,0,24,56V208a8,8,0,0,0,11.58,7.15L64,200.94l28.42,14.21a8,8,0,0,0,7.16,0L128,200.94l28.42,14.21a8,8,0,0,0,7.16,0L192,200.94l28.42,14.21A8,8,0,0,0,232,208V56A16,16,0,0,0,216,40ZM176,144H80a8,8,0,0,1,0-16h96a8,8,0,0,1,0,16Zm0-32H80a8,8,0,0,1,0-16h96a8,8,0,0,1,0,16Z"/>',
    bell: '<path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216Z"/>',
    chart: '<path d="M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1,0-16h8V136a8,8,0,0,1,8-8H72a8,8,0,0,1,8,8v64H96V88a8,8,0,0,1,8-8h32a8,8,0,0,1,8,8V200h16V40a8,8,0,0,1,8-8h40a8,8,0,0,1,8,8V200h8A8,8,0,0,1,232,208Z"/>',
    car: '<path d="M240,104H229.2L201.42,41.5A16,16,0,0,0,186.8,32H69.2a16,16,0,0,0-14.62,9.5L26.8,104H16a8,8,0,0,0,0,16h8v80a16,16,0,0,0,16,16H64a16,16,0,0,0,16-16v-8h96v8a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V120h8a8,8,0,0,0,0-16ZM80,152H56a8,8,0,0,1,0-16H80a8,8,0,0,1,0,16Zm120,0H176a8,8,0,0,1,0-16h24a8,8,0,0,1,0,16ZM44.31,104,69.2,48H186.8l24.89,56Z"/>',
    plus: '<path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z"/>',
    pencil: '<path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM192,108.68,147.31,64l24-24L216,84.68Z"/>',
    trash: '<path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM112,168a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm0-120H96V40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8Z"/>',
    check: '<path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"/>',
    x: '<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>',
    chevronRight: '<path d="M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z"/>',
    sync: '<path d="M228,48V96a12,12,0,0,1-12,12H168a12,12,0,0,1,0-24h19l-7.8-7.8a75.55,75.55,0,0,0-53.32-22.26h-.43A75.49,75.49,0,0,0,72.39,75.57,12,12,0,1,1,55.61,58.41a99.38,99.38,0,0,1,69.87-28.47H126A99.42,99.42,0,0,1,196.2,59.23L204,67V48a12,12,0,0,1,24,0ZM183.61,180.43a75.49,75.49,0,0,1-53.09,21.63h-.43A75.55,75.55,0,0,1,76.77,179.8L69,172H88a12,12,0,0,0,0-24H40a12,12,0,0,0-12,12v48a12,12,0,0,0,24,0V189l7.8,7.8A99.42,99.42,0,0,0,130,226.06h.56a99.38,99.38,0,0,0,69.87-28.47,12,12,0,0,0-16.78-17.16Z"/>',
    download: '<path d="M228,144v64a12,12,0,0,1-12,12H40a12,12,0,0,1-12-12V144a12,12,0,0,1,24,0v52H204V144a12,12,0,0,1,24,0Zm-108.49,8.49a12,12,0,0,0,17,0l40-40a12,12,0,0,0-17-17L140,115V32a12,12,0,0,0-24,0v83L96.49,95.51a12,12,0,0,0-17,17Z"/>',
    upload: '<path d="M228,144v64a12,12,0,0,1-12,12H40a12,12,0,0,1-12-12V144a12,12,0,0,1,24,0v52H204V144a12,12,0,0,1,24,0ZM96.49,80.49,116,61v83a12,12,0,0,0,24,0V61l19.51,19.52a12,12,0,1,0,17-17l-40-40a12,12,0,0,0-17,0l-40,40a12,12,0,1,0,17,17Z"/>',
    calendar: '<path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,48H48V48H72v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24Z"/>',
    pin: '<path d="M128,16a88.1,88.1,0,0,0-88,88c0,75.3,80,132.17,83.41,134.55a8,8,0,0,0,9.18,0C136,236.17,216,179.3,216,104A88.1,88.1,0,0,0,128,16Zm0,56a32,32,0,1,1-32,32A32,32,0,0,1,128,72Z"/>',
    clock: '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm56,112H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48a8,8,0,0,1,0,16Z"/>',
    coins: '<path d="M184,89.57V84c0-25.08-37.83-44-88-44S8,58.92,8,84v40c0,20.89,26.25,37.49,64,42.46V172c0,25.08,37.83,44,88,44s88-18.92,88-44V132C248,111.3,222.58,94.68,184,89.57ZM56,146.87C36.41,141.4,24,132.39,24,124V109.93c8.16,5.78,19.09,10.44,32,13.57Zm80-23.37c12.91-3.13,23.84-7.79,32-13.57V124c0,8.39-12.41,17.4-32,22.87Zm-16,71.37C100.41,189.4,88,180.39,88,172v-4.17c2.63.1,5.29.17,8,.17,3.88,0,7.67-.13,11.39-.35A121.92,121.92,0,0,0,120,171.41Zm0-44.62A163,163,0,0,1,96,152a163,163,0,0,1-24-1.75V126.46A183.74,183.74,0,0,0,96,128a183.74,183.74,0,0,0,24-1.54Zm64,48a165.45,165.45,0,0,1-48,0V174.4a179.48,179.48,0,0,0,24,1.6,183.74,183.74,0,0,0,24-1.54ZM232,172c0,8.39-12.41,17.4-32,22.87V171.5c12.91-3.13,23.84-7.79,32-13.57Z"/>',
    shield: '<path d="M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-34.32,69.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z"/>',
    doc: '<path d="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,176H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm0-32H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm-8-56V44l44,44Z"/>',
    oil: '<path d="M174,47.75a254.19,254.19,0,0,0-41.45-38.3,8,8,0,0,0-9.18,0A254.19,254.19,0,0,0,82,47.75C54.51,79.32,40,112.6,40,144a88,88,0,0,0,176,0C216,112.6,201.49,79.32,174,47.75Zm9.85,105.59a57.6,57.6,0,0,1-46.56,46.55A8.75,8.75,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z"/>',
    spark: '<path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z"/>',
    battery: '<path d="M256,96v64a8,8,0,0,1-16,0V96a8,8,0,0,1,16,0ZM224,80v96a24,24,0,0,1-24,24H32A24,24,0,0,1,8,176V80A24,24,0,0,1,32,56H200A24,24,0,0,1,224,80Zm-85.19,43.79A8,8,0,0,0,132,120H112.94l10.22-20.42a8,8,0,1,0-14.32-7.16l-16,32A8,8,0,0,0,100,136h19.06l-10.22,20.42a8,8,0,0,0,14.32,7.16l16-32A8,8,0,0,0,138.81,123.79Z"/>',
    tire: '<path d="M184,128c0,22.09-7.16,40-16,40s-16-17.91-16-40,7.16-40,16-40S184,105.91,184,128Zm56,96a8,8,0,0,1-8,8H92c-33.64,0-60-45.68-60-104S58.36,24,92,24h72c33.64,0,60,45.68,60,104,0,37.47-10.88,69.73-27.59,88H232A8,8,0,0,1,240,224ZM57.87,111.81a7.93,7.93,0,0,0,4.64-1.49L80,97.83l13.28,9.49a8,8,0,0,0,9.3-13L84.65,81.49a8,8,0,0,0-9.3,0L53.21,97.3a8,8,0,0,0,4.66,14.51Zm46.67,47.89L84.65,145.49a8,8,0,0,0-9.3,0L56,159.29a8,8,0,1,0,9.3,13L80,161.83l15.24,10.88a8,8,0,1,0,9.3-13Zm89.2,32.37c9.19-17,14.26-39.74,14.26-64.07s-5.07-47.09-14.26-64.07C185.38,48.5,174.82,40,164,40s-21.38,8.5-29.74,23.93C125.07,80.91,120,103.67,120,128s5.07,47.09,14.26,64.07C142.62,207.5,153.18,216,164,216S185.38,207.5,193.74,192.07Z"/>',
    steer: '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24ZM49.63,168H90.45l17,45.58A88.35,88.35,0,0,1,49.63,168ZM128,156a16,16,0,1,1,16-16A16,16,0,0,1,128,156Zm20.46,57.59L165.55,168h40.82A88.34,88.34,0,0,1,148.46,213.59ZM128,96a136.38,136.38,0,0,0-88,32.33V128a88,88,0,0,1,176,0v.33A136.38,136.38,0,0,0,128,96Z"/>',
    brake: '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm72-88a72,72,0,1,1-72-72A72.08,72.08,0,0,1,200,128Z"/>',
    wash: '<path d="M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z"/>',
    fuel: '<path d="M241,69.66,221.66,50.34a8,8,0,0,0-11.32,11.32L229.66,81A8,8,0,0,1,232,86.63V168a8,8,0,0,1-16,0V128a24,24,0,0,0-24-24H176V56a24,24,0,0,0-24-24H72A24,24,0,0,0,48,56V208H32a8,8,0,0,0,0,16H192a8,8,0,0,0,0-16H176V120h16a8,8,0,0,1,8,8v40a24,24,0,0,0,48,0V86.63A23.85,23.85,0,0,0,241,69.66ZM144,120H80a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Z"/>',
    filter: '<path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM144,176H112a8,8,0,0,1,0-16h32a8,8,0,0,1,0,16Zm32-40H80a8,8,0,0,1,0-16h96a8,8,0,0,1,0,16Zm32-40H48a8,8,0,0,1,0-16H208a8,8,0,0,1,0,16Z"/>',
    inspect: '<path d="M168,112a56,56,0,1,1-56-56A56,56,0,0,1,168,112Zm61.66,117.66a8,8,0,0,1-11.32,0l-50.06-50.07a88,88,0,1,1,11.32-11.31l50.06,50.06A8,8,0,0,1,229.66,229.66ZM112,184a72,72,0,1,0-72-72A72.08,72.08,0,0,0,112,184Z"/>',
    road: '<path d="M239,188.08,173.68,72h58A8.17,8.17,0,0,0,240,64.53,8,8,0,0,0,232,56H24.27A8.17,8.17,0,0,0,16,63.47,8,8,0,0,0,24,72H82.32L17,188.08a8,8,0,0,0,1.17,9.43,8.24,8.24,0,0,0,6,2.49H116a4,4,0,0,0,4-4V176.27a8.17,8.17,0,0,1,7.47-8.25,8,8,0,0,1,8.53,8v20a4,4,0,0,0,4,4h91.77a8.24,8.24,0,0,0,6-2.49A8,8,0,0,0,239,188.08ZM136,140a8,8,0,0,1-16,0V124a8,8,0,0,1,16,0Zm0-52a8,8,0,0,1-16,0V80a8,8,0,0,1,16,0Z"/>',
    engine: '<path d="M256,120v48a16,16,0,0,1-16,16H227.31L192,219.31A15.86,15.86,0,0,1,180.69,224H103.31A15.86,15.86,0,0,1,92,219.31L52.69,180A15.86,15.86,0,0,1,48,168.69V148H24v24a8,8,0,0,1-16,0V108a8,8,0,0,1,16,0v24H48V80A16,16,0,0,1,64,64h60V40H100a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16H140V64h40.69A15.86,15.86,0,0,1,192,68.69L227.31,104H240A16,16,0,0,1,256,120Z"/>',
    air: '<path d="M120,104H24a8,8,0,0,1-8-8.53A8.17,8.17,0,0,1,24.27,88H112a8,8,0,0,0,8-8.53A8.17,8.17,0,0,0,111.73,72H92.29a4,4,0,0,1-4-4.58A32,32,0,1,1,120,104Zm119.92-2.29a32,32,0,0,0-63.59-2.29,4,4,0,0,0,4,4.58h19.44a8.17,8.17,0,0,1,8.25,7.47,8,8,0,0,1-8,8.53H32.27A8.17,8.17,0,0,0,24,127.47,8,8,0,0,0,32,136H208A32,32,0,0,0,239.92,101.71ZM152,152H40.27A8.17,8.17,0,0,0,32,159.47,8,8,0,0,0,40,168H143.73a8.17,8.17,0,0,1,8.25,7.47,8,8,0,0,1-8,8.53H124.29a4,4,0,0,0-4,4.58A32,32,0,1,0,152,152Z"/>',
    sign: '<path d="M246,117.35,212.33,154.7a16,16,0,0,1-11.89,5.3H136v64a8,8,0,0,1-16,0V160H40a16,16,0,0,1-16-16V80A16,16,0,0,1,40,64h80V32a8,8,0,0,1,16,0V64h64.44a16,16,0,0,1,11.89,5.3L246,106.65A8,8,0,0,1,246,117.35Z"/>',
    dashLine: '<path d="M207.06,72.67A111.24,111.24,0,0,0,128,40h-.4C66.07,40.21,16,91,16,153.13V176a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V152A111.25,111.25,0,0,0,207.06,72.67ZM224,176H119.71l54.76-75.3a8,8,0,0,0-12.94-9.42L99.92,176H32V153.13c0-3.08.15-6.12.43-9.13H56a8,8,0,0,0,0-16H35.27c10.32-38.86,44-68.24,84.73-71.66V80a8,8,0,0,0,16,0V56.33A96.14,96.14,0,0,1,221,128H200a8,8,0,0,0,0,16h23.67c.21,2.65.33,5.31.33,8Z"/>',
    wrenchLine: '<path d="M226.76,69a8,8,0,0,0-12.84-2.88l-40.3,37.19-17.23-3.7-3.7-17.23,37.19-40.3A8,8,0,0,0,187,29.24,72,72,0,0,0,88,96,72.34,72.34,0,0,0,94,124.94L33.79,177c-.15.12-.29.26-.43.39a32,32,0,0,0,45.26,45.26c.13-.13.27-.28.39-.42L131.06,162A72,72,0,0,0,232,96,71.56,71.56,0,0,0,226.76,69ZM160,152a56.14,56.14,0,0,1-27.07-7,8,8,0,0,0-9.92,1.77L67.11,211.51a16,16,0,0,1-22.62-22.62L109.18,133a8,8,0,0,0,1.77-9.93,56,56,0,0,1,58.36-82.31l-31.2,33.81a8,8,0,0,0-1.94,7.1L141.83,108a8,8,0,0,0,6.14,6.14l26.35,5.66a8,8,0,0,0,7.1-1.94l33.81-31.2A56.06,56.06,0,0,1,160,152Z"/>',
    receiptLine: '<path d="M72,104a8,8,0,0,1,8-8h96a8,8,0,0,1,0,16H80A8,8,0,0,1,72,104Zm8,40h96a8,8,0,0,0,0-16H80a8,8,0,0,0,0,16ZM232,56V208a8,8,0,0,1-11.58,7.15L192,200.94l-28.42,14.21a8,8,0,0,1-7.16,0L128,200.94,99.58,215.15a8,8,0,0,1-7.16,0L64,200.94,35.58,215.15A8,8,0,0,1,24,208V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56Zm-16,0H40V195.06l20.42-10.22a8,8,0,0,1,7.16,0L96,199.06l28.42-14.22a8,8,0,0,1,7.16,0L160,199.06l28.42-14.22a8,8,0,0,1,7.16,0L216,195.06Z"/>',
    bellLine: '<path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z"/>',
    chartLine: '<path d="M224,200h-8V40a8,8,0,0,0-8-8H152a8,8,0,0,0-8,8V80H96a8,8,0,0,0-8,8v40H48a8,8,0,0,0-8,8v64H32a8,8,0,0,0,0,16H224a8,8,0,0,0,0-16ZM160,48h40V200H160ZM104,96h40V200H104ZM56,144H88v56H56Z"/>',
    carLine: '<path d="M240,104H229.2L201.42,41.5A16,16,0,0,0,186.8,32H69.2a16,16,0,0,0-14.62,9.5L26.8,104H16a8,8,0,0,0,0,16h8v80a16,16,0,0,0,16,16H64a16,16,0,0,0,16-16V184h96v16a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V120h8a8,8,0,0,0,0-16ZM69.2,48H186.8l24.89,56H44.31ZM64,200H40V184H64Zm128,0V184h24v16Zm24-32H40V120H216ZM56,144a8,8,0,0,1,8-8H80a8,8,0,0,1,0,16H64A8,8,0,0,1,56,144Zm112,0a8,8,0,0,1,8-8h16a8,8,0,0,1,0,16H176A8,8,0,0,1,168,144Z"/>',
  };

  function icon(name, cls) {
    if (document.documentElement.getAttribute('data-platform') === 'android') {
      var ms = MATERIAL_ICONS[name] || 'circle';
      return '<span class="msym ic ' + (cls || '') + '" aria-hidden="true">' + ms + '</span>';
    }
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  // Icon names for Material Symbols Rounded on Android (the Mac keeps Phosphor).
  var MATERIAL_ICONS = {
    dash: 'dashboard',
    wrench: 'build',
    receipt: 'receipt_long',
    bell: 'notifications',
    chart: 'bar_chart',
    car: 'directions_car',
    plus: 'add',
    pencil: 'edit',
    trash: 'delete',
    check: 'check',
    x: 'close',
    chevronRight: 'chevron_right',
    sync: 'sync',
    download: 'download',
    upload: 'upload',
    calendar: 'calendar_month',
    pin: 'location_on',
    clock: 'schedule',
    coins: 'payments',
    shield: 'shield',
    doc: 'description',
    oil: 'oil_barrel',
    spark: 'bolt',
    battery: 'battery_full',
    tire: 'tire_repair',
    steer: 'settings_input_component',
    brake: 'album',
    wash: 'local_car_wash',
    fuel: 'local_gas_station',
    filter: 'filter_alt',
    inspect: 'search',
    road: 'add_road',
    engine: 'settings',
    air: 'air',
    sign: 'signpost',
    dashLine: 'dashboard',
    wrenchLine: 'build',
    receiptLine: 'receipt_long',
    bellLine: 'notifications',
    chartLine: 'bar_chart',
    carLine: 'directions_car'
  };

  // GLVSKY wordmark + gauge brand mark. The wordmark is the custom geometric
  // cap set (G, L, V, S, K, Y) with the V drawn as a forked wrench/holder tool
  // — pin tips, pivot boss and a handle tail reaching above the cap line and
  // below the baseline. The mark is the flat mono version of the app icon
  // gauge, so it follows the theme ink and stays crisp at header size.
  var GLVSKY_WORDMARK_D = 'M 25.31 17.83 C 21.3 12.5 15.01 11.68 10.29 15.86 C 5.57 20.05 3.73 28.08 5.91 35.05 C 8.08 42.01 13.65 45.97 19.22 44.5 C 24.79 43.03 28.8 36.54 28.8 29 L 16.3 29 M 44.2 10 L 44.2 44.4 L 59.6 44.4 M 71.48 5.5 L 81.68 44.5 L 91.88 5.5 M 81.68 44.5 L 81.68 57 M 71.08 5.8 L 65.98 4.2 M 92.28 5.8 L 97.18 4.2 M 85.38 44.5 C 85.38 42.46 83.72 40.8 81.68 40.8 C 79.63 40.8 77.98 42.46 77.98 44.5 C 77.98 46.54 79.63 48.2 81.68 48.2 C 83.72 48.2 85.38 46.54 85.38 44.5 M 128.03 15.8 C 125.81 12.6 122.47 13 119.69 13 C 115.23 13 109.3 14.6 109.3 18.8 C 109.3 23.8 114.49 25.8 119.5 29 C 124.51 32.2 129.7 34.2 129.7 39.2 C 129.7 43.4 123.77 45 119.31 45 C 116.53 45 113.19 45.4 110.97 42.2 M 145.5 10 L 145.5 48 M 161 12.3 L 147.1 29 L 161 45.7 M 176.35 11.8 L 185.85 28.2 L 195.35 11.8 M 185.85 28.2 L 185.85 48';

  function wordmark() {
    return '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" fill="none">' +
        '<path d="M 26.1 33.7 A 15 15 0 1 0 13.9 33.7" stroke="currentColor" stroke-width="6.4" stroke-linecap="round"/>' +
        '<path d="M 27.67 12.33 L 21.73 20.88 L 18.69 23.08 L 16.92 21.31 L 19.12 18.27 Z" fill="var(--scarlet-fill, #D2402F)"/>' +
        '<circle cx="20" cy="20" r="3.55" fill="currentColor"/>' +
      '</svg>' +
      '<svg class="wordmark" viewBox="0 0 200 62" role="img" aria-label="GLVSKY" fill="none" stroke="currentColor" stroke-width="7.2" stroke-linecap="butt" stroke-linejoin="round">' +
        '<path d="' + GLVSKY_WORDMARK_D + '"/>' +
      '</svg>';
  }

  // ---------- state ----------

  var state = {
    mode: 'local',
    doc: C.normalizeDoc(null),
    prefs: { currency: C.DEFAULT_CURRENCY, selectedVehicleId: '', appearance: 'system', favoriteStations: [], fuelOdoMode: 'trip', stationCountry: '' },
    meta: null,
    deviceId: 'web',
    view: 'dash',
    period: 'month',
    costsTab: 'costs',
    syncStatus: null,
    discovery: { status: 'idle', hubs: [], error: '' },
    pairRequests: [],
    saveChain: Promise.resolve(),
    modal: null
  };

  var tabGlass = { drag: null, hoverIndex: -1, suppressClickUntil: 0, lastScrollY: 0, scrollIdle: null };
  var syncInFlight = false;
  var importMode = 'backup';
  var pairing = null;
  var pairChoice = null;
  var redeemCallback = null;
  var redeemInFlight = false;
  var discoverTimer = null;
  var scanPrevStatus = null;
  var lineState = null;
  var lineGroups = [];

  // ---------- small helpers ----------

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function currencySymbol() { return C.currencySymbol(state.prefs.currency); }
  function money(n) { return C.money(n, currencySymbol()); }

  function normalizeAppearance(mode) {
    return mode === 'light' || mode === 'dark' ? mode : 'system';
  }

  // Applies the stored appearance to the page and tells the native shells to
  // match: the Mac window appearance (glass rail + system glass) and Android's
  // window and system bars.
  function applyAppearance(mode) {
    var pref = normalizeAppearance(mode);
    state.prefs.appearance = pref;
    if (window.__gloveskyAppearance) window.__gloveskyAppearance(pref);
    if (window.ipc && typeof window.ipc.postMessage === 'function' && document.documentElement.classList.contains('native-glass')) {
      window.ipc.postMessage(JSON.stringify({ action: 'appearance', appearance: pref }));
    }
    if (window.AndroidBridge && typeof window.AndroidBridge.setAppearance === 'function') {
      try { window.AndroidBridge.setAppearance(pref); } catch (e) { /* ignore */ }
    }
    if (window.GloveskyMaterial) window.GloveskyMaterial.sync();
  }
  function today() { return C.todayISO(); }
  function vehicleList() { return C.vehicles(state.doc.records); }
  function unitOf(v) { return C.distanceUnit(v); }
  function findLive(id) {
    var rs = C.live(state.doc.records);
    for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
    return null;
  }
  function currentVehicle() {
    var vs = vehicleList();
    if (!vs.length) return null;
    for (var i = 0; i < vs.length; i++) if (vs[i].id === state.prefs.selectedVehicleId) return vs[i];
    return vs[0];
  }
  function newestFirst(a, b) {
    return String(b.date || '').localeCompare(String(a.date || '')) || ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function timeAgo(ts) {
    if (!ts) return 'never';
    var diff = Date.now() - ts;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' min ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' h ago';
    if (diff < 2 * 86400000) return 'yesterday';
    return C.fmtDate(C.todayISO(new Date(ts)));
  }
  function vehicleLine(v) {
    var parts = [];
    if (v.year) parts.push(String(v.year));
    if (v.make || v.model) parts.push([v.make, v.model].filter(Boolean).join(' '));
    if (v.plate) parts.push(v.plate);
    return parts.length ? parts.join(' · ') : (v.vehicleType || 'Vehicle');
  }
  function shortenPath(p) { return String(p || '').replace(/^\/Users\/[^/]+/, '~'); }

  // Light haptic feedback on Android (follows the system touch-feedback setting).
  function haptic(kind) {
    if (document.documentElement.getAttribute('data-platform') !== 'android') return;
    if (window.AndroidBridge && typeof window.AndroidBridge.haptic === 'function') {
      try { window.AndroidBridge.haptic(kind || 'light'); } catch (e) { /* ignore */ }
    }
  }

  // Screen-reader announcement for section changes (the toast root handles
  // its own polite live region).
  var announceTimer = null;
  function announce(msg) {
    var el = $('srAnnounce');
    if (!el || !msg) return;
    if (announceTimer) clearTimeout(announceTimer);
    el.textContent = '';
    announceTimer = setTimeout(function () {
      announceTimer = null;
      el.textContent = msg;
    }, 40);
  }
  function viewAnnounceName(id) {
    var names = { dash: 'Home', services: 'Services', costs: 'Costs', reminders: 'Reminders', reports: 'Reports', garage: 'Garage' };
    return names[id] || '';
  }

  // True when Back would be consumed inside the page (sheet/menu open, or a
  // section other than Home). The Android shell picks a plain callback then,
  // and the Android 14+ gesture animation when Back would leave the app.
  function backHandledNow() {
    if (document.querySelector('#modalRoot .modal-backdrop')) return true;
    if (state.mode === 'android' && currentVehicle() && state.view !== 'dash') return true;
    return false;
  }

  function updateBackHandled() {
    if (state.mode !== 'android' || !window.AndroidBridge || typeof window.AndroidBridge.setBackHandled !== 'function') return;
    try { window.AndroidBridge.setBackHandled(backHandledNow() ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  // Hand the active date reminders to the Android shell, which arms the alarms.
  function syncReminderAlarms() {
    if (state.mode !== 'android' || !window.AndroidBridge || typeof window.AndroidBridge.scheduleReminders !== 'function') return;
    var list = [];
    var seen = {};
    vehicleList().forEach(function (v) {
      C.activeReminders(state.doc.records, v.id).forEach(function (r) {
        if (!r || !r.id || seen[r.id] || !r.dueDate) return;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.dueDate))) return;
        seen[r.id] = true;
        list.push({ id: r.id, title: r.title || 'Reminder', kind: r.kind || 'Reminder', dueDate: r.dueDate, vehicle: v.name || '' });
      });
    });
    try { window.AndroidBridge.scheduleReminders(JSON.stringify(list)); } catch (e) { /* ignore */ }
  }

  var KIND_LOOK = {
    'Service': { cls: 'petrol', icon: 'wrench' },
    'Tires': { cls: 'petrol', icon: 'tire' },
    'Inspection': { cls: 'petrol', icon: 'inspect' },
    'Insurance': { cls: 'copper', icon: 'shield' },
    'Registration': { cls: 'copper', icon: 'doc' },
    'Tax': { cls: 'copper', icon: 'receipt' },
    'Other': { cls: 'slate', icon: 'bell' }
  };
  function kindLook(kind) { return KIND_LOOK[kind] || KIND_LOOK['Other']; }

  var EXPENSE_ICON = {
    'Fuel': 'fuel',
    'Car wash': 'wash',
    'Toll': 'road',
    'Parking': 'sign',
    'Insurance': 'shield',
    'Registration': 'doc',
    'Tax': 'doc',
    'Fine': 'receipt'
  };

  // Pick a glyph from what was actually done, so the ledger reads at a glance.
  function serviceIcon(r) {
    var parts = [];
    if (r.title) parts.push(r.title);
    if (r.serviceType) parts.push(r.serviceType);
    if (Array.isArray(r.items)) {
      r.items.forEach(function (it) { if (it && it.name) parts.push(it.name); });
    }
    var t = parts.join(' ').toLowerCase();
    if (/spark|plug|ignition/.test(t)) return 'spark';
    if (/brake|pad|rotor|disc/.test(t)) return 'brake';
    if (/align|suspens|steer/.test(t)) return 'steer';
    if (/tire|tyre|wheel|rotation/.test(t)) return 'tire';
    if (/wash|clean|detail|polish/.test(t)) return 'wash';
    if (/battery|alternator|electrical/.test(t)) return 'battery';
    if (/filter/.test(t)) return 'filter';
    if (/aircon|air conditioning|cabin/.test(t)) return 'air';
    if (/engine|overhaul|tune|timing|belt/.test(t)) return 'engine';
    if (/inspect|check|diagnos|scan|test/.test(t)) return 'inspect';
    if (/oil|lube|fluid|coolant|change/.test(t)) return 'oil';
    return 'wrench';
  }

  function entryLook(r) {
    if (r.type === 'service') return { cls: 'petrol', icon: serviceIcon(r) };
    if (r.type === 'income') return { cls: 'good', icon: 'coins' };
    var cat = r.category || 'Other';
    if (cat === 'Fine') return { cls: 'brake', icon: 'receipt' };
    if (cat === 'Insurance') return { cls: 'copper', icon: 'shield' };
    if (cat === 'Registration' || cat === 'Tax') return { cls: 'copper', icon: 'doc' };
    return { cls: 'copper', icon: EXPENSE_ICON[cat] || 'receipt' };
  }
  function entryTitle(r) {
    if (r.type === 'service') return r.title ? r.title : C.serviceSummary(r);
    if (r.type === 'income') return r.source || 'Income';
    return r.category || 'Cost';
  }

  // ---------- persistence ----------

  // Device-local UI state: last section, scroll per section and an open form
  // draft. Stored in localStorage on the web/Mac and in SharedPreferences on
  // Android, so a killed process comes back where the user left off.
  var UI_KEY = 'glovesky.ui.v1';
  var uiState = { view: '', costsTab: '', scroll: {}, draft: null };
  var uiSaveTimer = null;
  var currentScrollKey = '';
  var modalDraft = null;
  var modalDragging = null;
  var modalCloseTimer = null;
  var skipModalFocus = false;

  function readUiState() {
    var raw = '';
    if (window.AndroidBridge && typeof window.AndroidBridge.loadUiState === 'function') {
      try { raw = window.AndroidBridge.loadUiState() || ''; } catch (e) { raw = ''; }
    } else {
      try { raw = localStorage.getItem(UI_KEY) || ''; } catch (e) { raw = ''; }
    }
    var obj = null;
    if (raw) { try { obj = JSON.parse(raw); } catch (e) { obj = null; } }
    if (!obj || typeof obj !== 'object') obj = {};
    uiState = {
      view: typeof obj.view === 'string' ? obj.view : '',
      costsTab: typeof obj.costsTab === 'string' ? obj.costsTab : '',
      scroll: obj.scroll && typeof obj.scroll === 'object' ? obj.scroll : {},
      draft: obj.draft && typeof obj.draft === 'object' ? obj.draft : null
    };
  }

  function writeUiStateNow() {
    if (uiSaveTimer) { clearTimeout(uiSaveTimer); uiSaveTimer = null; }
    var json = JSON.stringify(uiState);
    if (window.AndroidBridge && typeof window.AndroidBridge.saveUiState === 'function') {
      try { window.AndroidBridge.saveUiState(json); } catch (e) { /* ignore */ }
    } else {
      try { localStorage.setItem(UI_KEY, json); } catch (e) { /* ignore */ }
    }
  }

  function writeUiState() {
    if (uiSaveTimer) return;
    uiSaveTimer = setTimeout(function () { uiSaveTimer = null; writeUiStateNow(); }, 150);
  }

  function noticeView() {
    if (uiState.view === state.view && uiState.costsTab === state.costsTab) return;
    uiState.view = state.view;
    uiState.costsTab = state.costsTab;
    writeUiState();
  }

  function noticeScroll() {
    if (!currentScrollKey) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (uiState.scroll[currentScrollKey] === y) return;
    uiState.scroll[currentScrollKey] = y;
    writeUiState();
  }

  window.__gloveskyOnPause = function () {
    noticeView();
    noticeScroll();
    writeUiStateNow();
  };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) window.__gloveskyOnPause();
  });

  function saveDocLocal() {
    state.doc.settings.currency = state.prefs.currency;
    state.doc.settings.selectedVehicleId = state.prefs.selectedVehicleId;
    state.doc.settings.appearance = state.prefs.appearance;
    state.doc.settings.favoriteStations = normalizeFavoriteStations(state.prefs.favoriteStations);
    state.doc.settings.fuelOdoMode = normalizeOdoMode(state.prefs.fuelOdoMode);
    state.doc.settings.stationCountry = normalizeCountryCode(state.prefs.stationCountry);
    if (state.mode === 'android' && window.AndroidBridge) {
      try { window.AndroidBridge.saveState(JSON.stringify(state.doc)); } catch (e) { /* ignore */ }
    } else if (state.mode === 'local') {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state.doc)); } catch (e) { /* ignore */ }
    }
  }

  function persist() {
    if (state.mode === 'server') {
      var payload = { records: state.doc.records };
      state.saveChain = state.saveChain.then(function () {
        return fetch('/api/v1/ui-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (r) { return r.json(); }).then(function (res) {
          if (res && res.ok && Array.isArray(res.records)) {
            var merged = C.mergeRecords(state.doc.records, res.records);
            if (JSON.stringify(merged) !== JSON.stringify(state.doc.records)) {
              state.doc.records = merged;
              render();
            }
          }
        }).catch(function () {
          toast('Could not save — is the Mac app still running?');
        });
      });
    } else {
      saveDocLocal();
      if (state.mode === 'android') {
        androidLocalSaved();
        syncReminderAlarms();
      }
    }
  }

  // The Mac hub tells the page when the phone has pushed records into it or
  // asked to pair.
  window.__gloveskyRemoteChange = function () {
    if (state.mode !== 'server') return;
    checkPairRequests();
    fetch('/api/v1/ui-state', { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (data) {
      if (!data || !data.ok || !Array.isArray(data.records)) return;
      var meta = data.meta || null;
      var prev = state.meta || {};
      var metaChanged = !!meta && JSON.stringify({ p: meta.pairCode, d: meta.devices || [] }) !== JSON.stringify({ p: prev.pairCode, d: prev.devices || [] });
      if (meta) state.meta = meta;
      var merged = C.mergeRecords(state.doc.records, data.records);
      var recChanged = JSON.stringify(merged) !== JSON.stringify(state.doc.records);
      if (recChanged) state.doc.records = merged;
      if (recChanged || (metaChanged && state.view === 'garage')) render();
    }).catch(function () { /* ignore */ });
  };

  function savePrefs() {
    state.doc.settings.currency = state.prefs.currency;
    state.doc.settings.selectedVehicleId = state.prefs.selectedVehicleId;
    state.doc.settings.appearance = state.prefs.appearance;
    state.doc.settings.favoriteStations = normalizeFavoriteStations(state.prefs.favoriteStations);
    state.doc.settings.fuelOdoMode = normalizeOdoMode(state.prefs.fuelOdoMode);
    state.doc.settings.stationCountry = normalizeCountryCode(state.prefs.stationCountry);
    if (state.mode === 'server') {
      fetch('/api/v1/ui-prefs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefs: {
          currency: state.prefs.currency,
          selectedVehicleId: state.prefs.selectedVehicleId,
          appearance: state.prefs.appearance,
          favoriteStations: state.doc.settings.favoriteStations,
          fuelOdoMode: state.doc.settings.fuelOdoMode,
          stationCountry: state.doc.settings.stationCountry
        } })
      }).catch(function () { /* non-fatal */ });
    } else {
      saveDocLocal();
    }
  }

  function putRecord(rec) {
    rec.updatedAt = C.nextTimestamp(state.doc.records);
    rec.origin = state.deviceId;
    state.doc.records = C.mergeRecords(state.doc.records, [rec]);
    persist();
  }

  function deleteRecord(rec) {
    var tomb = {
      id: rec.id, type: rec.type, vehicleId: rec.vehicleId,
      updatedAt: C.nextTimestamp(state.doc.records), origin: state.deviceId, deleted: true
    };
    state.doc.records = C.mergeRecords(state.doc.records, [tomb]);
    persist();
  }

  function deleteVehicleCascade(v) {
    var targets = [];
    state.doc.records.forEach(function (r) {
      if (r && !r.deleted && r.vehicleId === v.id) targets.push(r);
    });
    targets.push(v);
    var ts = C.nextTimestamp(state.doc.records);
    var tombs = targets.map(function (r, i) {
      return { id: r.id, type: r.type, vehicleId: r.vehicleId, updatedAt: ts + i, origin: state.deviceId, deleted: true };
    });
    state.doc.records = C.mergeRecords(state.doc.records, tombs);
    if (state.prefs.selectedVehicleId === v.id) {
      var rest = vehicleList();
      state.prefs.selectedVehicleId = rest.length ? rest[0].id : '';
      savePrefs();
    }
    persist();
  }

  // ---------- boot ----------

  function load() {
    if (window.AndroidBridge) {
      state.mode = 'android';
      var raw = '';
      try { raw = window.AndroidBridge.loadState(); } catch (e) { raw = ''; }
      state.doc = C.normalizeDoc(raw);
      var dev = 'android-device';
      try { dev = window.AndroidBridge.deviceId() || dev; } catch (e2) { /* ignore */ }
      state.deviceId = dev;
      state.prefs.currency = C.normalizeCurrency(state.doc.settings.currency);
      state.prefs.selectedVehicleId = state.doc.settings.selectedVehicleId || '';
      state.prefs.appearance = normalizeAppearance(state.doc.settings.appearance);
      state.prefs.favoriteStations = normalizeFavoriteStations(state.doc.settings.favoriteStations);
      state.prefs.fuelOdoMode = normalizeOdoMode(state.doc.settings.fuelOdoMode);
      state.prefs.stationCountry = normalizeCountryCode(state.doc.settings.stationCountry);
      finishBoot();
      return;
    }
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      fetch('/api/v1/ui-state', { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('no server');
        return r.json();
      }).then(function (data) {
        if (!data || !data.ok || !data.meta) throw new Error('no server');
        state.mode = 'server';
        state.meta = data.meta;
        state.deviceId = data.meta.deviceId || 'mac-ui';
        state.doc = C.normalizeDoc({ records: data.records || [], settings: {} });
        var prefs = data.prefs || {};
        state.prefs.currency = C.normalizeCurrency(prefs.currency);
        state.prefs.selectedVehicleId = typeof prefs.selectedVehicleId === 'string' ? prefs.selectedVehicleId : '';
        state.prefs.appearance = normalizeAppearance(prefs.appearance);
        state.prefs.favoriteStations = normalizeFavoriteStations(prefs.favoriteStations);
        state.prefs.fuelOdoMode = normalizeOdoMode(prefs.fuelOdoMode);
        state.prefs.stationCountry = normalizeCountryCode(prefs.stationCountry);
        finishBoot();
      }).catch(function () {
        bootLocal();
      });
      return;
    }
    bootLocal();
  }

  function bootLocal() {
    state.mode = 'local';
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    state.doc = C.normalizeDoc(raw);
    var dev = null;
    try { dev = localStorage.getItem(DEVICE_KEY); } catch (e2) { dev = null; }
    if (!dev) {
      dev = 'web-' + C.uid();
      try { localStorage.setItem(DEVICE_KEY, dev); } catch (e3) { /* ignore */ }
    }
    state.deviceId = dev;
    state.prefs.currency = C.normalizeCurrency(state.doc.settings.currency);
    state.prefs.selectedVehicleId = state.doc.settings.selectedVehicleId || '';
    state.prefs.appearance = normalizeAppearance(state.doc.settings.appearance);
    state.prefs.favoriteStations = normalizeFavoriteStations(state.doc.settings.favoriteStations);
    state.prefs.fuelOdoMode = normalizeOdoMode(state.doc.settings.fuelOdoMode);
    state.prefs.stationCountry = normalizeCountryCode(state.doc.settings.stationCountry);
    finishBoot();
  }

  function fillDatalists() {
    var dl = $('serviceTypeList');
    if (!dl) return;
    dl.innerHTML = C.SERVICE_TYPES.map(function (t) { return '<option value="' + esc(t) + '"></option>'; }).join('');
  }

  function finishBoot() {
    readUiState();
    if (uiState.view && VIEW_ORDER.indexOf(uiState.view) >= 0) state.view = uiState.view;
    if (uiState.costsTab === 'fuel' || uiState.costsTab === 'income' || uiState.costsTab === 'costs') state.costsTab = uiState.costsTab;
    fillDatalists();
    applyAppearance(state.prefs.appearance);
    render();
    restoreModalDraft();
    if (state.mode === 'android') {
      androidAutoSync();
      syncReminderAlarms();
    }
    if (state.mode === 'server') {
      checkPairRequests();
      setInterval(function () { if (!document.hidden) checkPairRequests(); }, 3000);
    }
  }

  // ---------- shell rendering ----------

  function navList(v) {
    var recs = state.doc.records;
    var attention = 0;
    if (v) {
      var curOdo = C.latestOdometer(recs, v);
      C.activeReminders(recs, v.id).forEach(function (r) {
        var st = C.reminderStatus(r, v, curOdo, today());
        if (st.state === 'overdue' || st.state === 'soon') attention++;
      });
    }
    return [
      { id: 'dash', label: 'Dashboard', icon: 'dash' },
      { id: 'services', label: 'Services', icon: 'wrench' },
      { id: 'costs', label: 'Costs', icon: 'receipt' },
      { id: 'reminders', label: 'Reminders', icon: 'bell', badge: attention },
      { id: 'reports', label: 'Reports', icon: 'chart' },
      { id: 'garage', label: 'Garage', icon: 'car' }
    ];
  }

  function vehicleSelectHtml(v, idAttr, withLabel) {
    var vs = vehicleList();
    var opts = vs.map(function (x) {
      var odo = C.latestOdometer(state.doc.records, x);
      var label = withLabel ? x.name + ' · ' + C.group(odo, 0) + ' ' + C.distanceUnit(x) : x.name;
      return '<option value="' + esc(x.id) + '"' + (x.id === v.id ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
    return (withLabel ? '<label for="' + idAttr + '">Vehicle</label>' : '') +
      '<div class="vehicle-select-wrap">' + icon('car') +
      '<select id="' + idAttr + '" class="vehicle-select" data-change="vehicle" aria-label="Vehicle">' + opts + '</select></div>';
  }

  function renderSidebar(v) {
    var el = $('sidebar');
    if (!el) return;
    var foot = state.mode === 'server'
      ? '<b>On this Mac</b> · your data stays here.'
      : state.mode === 'android'
        ? '<b>On this phone</b> · syncs with your Mac over Wi-Fi. Nothing in the cloud.'
        : '<b>In this browser</b> · no account, no subscription.';
    el.innerHTML =
      '<div class="brand">' + wordmark() + '</div>' +
      (v ? '<div class="vehicle-switch">' + vehicleSelectHtml(v, 'vehicleSelectDesktop', true) + '</div>' : '') +
      '<div class="sidebar-foot">' + foot + '</div>';
  }

  function renderMobileTop(v) {
    var el = $('mobileTop');
    if (!el) return;
    var brand = '<div class="brand">' + wordmark() + '</div>';
    if (!v) { el.innerHTML = brand; return; }
    el.innerHTML = brand + '<div class="vehicle-switch">' + vehicleSelectHtml(v, 'vehicleSelectMobile', false) + '</div>' + syncSlotHtml();
  }

  // ---------- liquid glass tab bar ----------
  // The phone navigation is a floating glass capsule. A translucent lens sits
  // behind the active tab, springs between tabs, stretches toward the finger
  // while you drag across the bar, and previews on hover with a mouse. While
  // the page scrolls down the capsule tucks away slightly and settles back when
  // scrolling stops.

  function tabButtons() {
    var bar = $('tabbar');
    if (!bar) return [];
    return Array.prototype.slice.call(bar.querySelectorAll('.tab-item'));
  }

  function tabActiveIndex() {
    var btns = tabButtons();
    for (var i = 0; i < btns.length; i++) if (btns[i].classList.contains('active')) return i;
    return 0;
  }

  function tabSlot(i) {
    var btns = tabButtons();
    var btn = btns[i];
    if (!btn) return null;
    var left = btn.offsetLeft;
    var width = btn.offsetWidth;
    return { left: left, right: left + width, width: width, center: left + width / 2 };
  }

  function placeTabMark(el, left, width) {
    if (!el) return;
    el.style.width = Math.max(0, width) + 'px';
    el.style.transform = 'translate3d(' + left + 'px,0,0)';
  }

  function alignTabLens(index, instant) {
    var bar = $('tabbar');
    if (!bar) return;
    var lens = bar.querySelector('.tab-lens');
    if (!lens) return;
    var slot = tabSlot(index);
    if (!slot) return;
    if (instant) {
      bar.classList.add('no-transition');
      placeTabMark(lens, slot.left, slot.width);
      void lens.offsetWidth;
      bar.classList.remove('no-transition');
    } else {
      placeTabMark(lens, slot.left, slot.width);
    }
    hideTabHover();
  }

  function tabIndexAt(clientX) {
    var bar = $('tabbar');
    if (!bar) return -1;
    var rect = bar.getBoundingClientRect();
    var x = clientX - rect.left - bar.clientLeft;
    var btns = tabButtons();
    var best = -1, bestD = Infinity;
    for (var i = 0; i < btns.length; i++) {
      var cx = btns[i].offsetLeft + btns[i].offsetWidth / 2;
      var d = Math.abs(x - cx);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function setTabPreview(index) {
    var btns = tabButtons();
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('lens-preview', i === index);
  }

  function hideTabHover() {
    var bar = $('tabbar');
    var hover = bar && bar.querySelector('.tab-hover');
    if (hover) hover.classList.remove('on');
    tabGlass.hoverIndex = -1;
  }

  function updateTabHover(ev) {
    var bar = $('tabbar');
    if (!bar) return;
    var hover = bar.querySelector('.tab-hover');
    if (!hover) return;
    var idx = tabIndexAt(ev.clientX);
    if (idx < 0 || idx === tabActiveIndex()) { hideTabHover(); return; }
    if (idx === tabGlass.hoverIndex) return;
    var slot = tabSlot(idx);
    if (!slot) return;
    tabGlass.hoverIndex = idx;
    haptic('light');
    placeTabMark(hover, slot.left, slot.width);
    hover.classList.add('on');
  }

  function setTabCompact(on) {
    var bar = $('tabbar');
    if (!bar) return;
    var want = !!on;
    if (bar.classList.contains('compact') === want) return;
    bar.classList.toggle('compact', want);
  }

  function updateTabScrollFluid() {
    var bar = $('tabbar');
    if (!bar || bar.style.display === 'none') return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var dy = y - tabGlass.lastScrollY;
    tabGlass.lastScrollY = y;
    if (y <= 4) setTabCompact(false);
    else if (dy > 2) setTabCompact(true);
    else if (dy < -2) setTabCompact(false);
    if (tabGlass.scrollIdle) { clearTimeout(tabGlass.scrollIdle); tabGlass.scrollIdle = null; }
    if (bar.classList.contains('compact')) {
      tabGlass.scrollIdle = setTimeout(function () {
        tabGlass.scrollIdle = null;
        setTabCompact(false);
      }, 420);
    }
  }

  function wireTabGlass() {
    var bar = $('tabbar');
    if (!bar || bar.__tabGlassWired) return;
    bar.__tabGlassWired = true;
    bar.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      var btn = ev.target && ev.target.closest ? ev.target.closest('.tab-item') : null;
      if (!btn) return;
      setTabCompact(false);
      tabGlass.drag = {
        pointerId: ev.pointerId, startX: ev.clientX, startY: ev.clientY,
        anchor: tabActiveIndex(), lastIndex: tabIndexAt(ev.clientX), active: false,
        lastX: ev.clientX, lastT: Date.now(), vx: 0
      };
    });
    bar.addEventListener('pointermove', function (ev) {
      var barEl = $('tabbar');
      if (!barEl) return;
      var d = tabGlass.drag;
      if (!d) {
        if (ev.pointerType === 'mouse') updateTabHover(ev);
        return;
      }
      if (ev.pointerId !== d.pointerId) return;
      var dx = ev.clientX - d.startX, dy = ev.clientY - d.startY;
      if (!d.active) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx) + 6) { tabGlass.drag = null; return; }
        d.active = true;
        barEl.classList.add('dragging');
        try { barEl.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        hideTabHover();
      }
      var target = tabIndexAt(ev.clientX);
      if (target < 0) return;
      if (d.lastIndex !== target) {
        d.lastIndex = target;
        haptic('light');
      }
      setTabPreview(target === d.anchor ? -1 : target);
      var slot = tabSlot(target);
      var lens = barEl.querySelector('.tab-lens');
      var first = tabSlot(0), last = tabSlot(tabButtons().length - 1);
      if (!slot || !lens || !first || !last) return;
      var rect = barEl.getBoundingClientRect();
      var x = ev.clientX - rect.left - barEl.clientLeft;
      // The pill rides under the finger, kept inside the bar, and swells a
      // little as it crosses the gap between two tabs before settling onto
      // the tab it is over; a fast flick stretches it slightly further.
      var nowMs = Date.now();
      var dtMove = nowMs - d.lastT;
      if (dtMove > 0) {
        var instVx = (ev.clientX - d.lastX) / dtMove;
        d.vx = d.vx * 0.6 + instVx * 0.4;
      }
      d.lastX = ev.clientX;
      d.lastT = nowMs;
      var speedStretch = Math.min(0.12, Math.abs(d.vx || 0) * 0.025);
      var half = slot.width / 2;
      var center = Math.max(first.left + half, Math.min(last.right - half, x));
      var off = Math.min(1, Math.abs(x - slot.center) / Math.max(1, half));
      var width = slot.width * (1 + off * 0.2 + speedStretch);
      placeTabMark(lens, center - width / 2, width);
    });
    var finishDrag = function (ev) {
      var d = tabGlass.drag;
      if (!d || (ev && ev.pointerId !== d.pointerId)) return;
      tabGlass.drag = null;
      var barEl = $('tabbar');
      if (!barEl) return;
      barEl.classList.remove('dragging');
      try {
        if (ev && barEl.hasPointerCapture && barEl.hasPointerCapture(ev.pointerId)) barEl.releasePointerCapture(ev.pointerId);
      } catch (e) { /* ignore */ }
      setTabPreview(-1);
      if (!d.active) return;
      tabGlass.suppressClickUntil = Date.now() + 380;
      if (ev && ev.type === 'pointerup') {
        var target = tabIndexAt(ev.clientX);
        var btns = tabButtons();
        var view = target >= 0 && btns[target] ? btns[target].getAttribute('data-view') : '';
        if (view && view !== state.view) {
          state.view = view;
          renderFluid();
          return;
        }
      }
      alignTabLens(tabActiveIndex(), false);
    };
    bar.addEventListener('pointerup', finishDrag);
    bar.addEventListener('pointercancel', finishDrag);
    bar.addEventListener('pointerleave', function (ev) {
      if (!tabGlass.drag && ev.pointerType === 'mouse') hideTabHover();
    });
    bar.addEventListener('click', function (ev) {
      if (Date.now() < tabGlass.suppressClickUntil) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    }, true);
  }

  function wireModalScrollLock() {
    var root = $('modalRoot');
    if (!root || root.__scrollLockWired) return;
    root.__scrollLockWired = true;
    var apply = function () {
      var open = !!root.querySelector('.modal-backdrop');
      document.documentElement.classList.toggle('modal-open', open);
    };
    apply();
    if (window.MutationObserver) new MutationObserver(apply).observe(root, { childList: true, subtree: true });
  }

  function renderTabbar(v) {
    var el = $('tabbar');
    if (!el) return;
    if (!v) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = '';
    el.classList.remove('dragging', 'compact');
    el.innerHTML = '<span class="tab-lens" aria-hidden="true"></span>' +
      '<span class="tab-hover" aria-hidden="true"></span>' +
      navList(v).map(function (it) {
        var label = it.id === 'dash' ? 'Home' : it.label;
        var on = state.view === it.id;
        var name = label + (it.badge ? ', ' + it.badge + ' need attention' : '');
        return '<button class="tab-item' + (on ? ' active' : '') + '" data-act="nav" data-view="' + it.id + '" aria-label="' + esc(name) + '" title="' + esc(label) + '"' + (on ? ' aria-current="page"' : '') + '>' +
          icon(on ? it.icon : SECTION_ICON[it.id][0]) +
          '<span class="tab-label" aria-hidden="true">' + esc(label) + '</span>' +
          (it.badge ? '<span class="nav-count">' + it.badge + '</span>' : '') + '</button>';
      }).join('');
    alignTabLens(tabActiveIndex(), true);
    tabGlass.lastScrollY = window.pageYOffset || 0;
  }

  var SECTION_ICON = {
    dash: ['dashLine', 'dash'],
    services: ['wrenchLine', 'wrench'],
    costs: ['receiptLine', 'receipt'],
    reminders: ['bellLine', 'bell'],
    reports: ['chartLine', 'chart'],
    garage: ['carLine', 'car']
  };

  function renderRail(v) {
    var el = $('rail');
    var app = $('app');
    if (app) app.classList.toggle('has-rail', !!v);
    if (!el) return;
    if (!v) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = '';
    el.innerHTML = navList(v).map(function (it) {
      var ic = SECTION_ICON[it.id] || SECTION_ICON.dash;
      var on = state.view === it.id;
      return '<button class="rail-item' + (on ? ' active' : '') + '" data-act="nav" data-view="' + it.id + '" aria-label="' + esc(it.label) + '" title="' + esc(it.label) + '"' + (on ? ' aria-current="page"' : '') + '>' +
        icon(on ? ic[1] : ic[0]) +
        (it.badge ? '<span class="rail-count">' + it.badge + '</span>' : '') + '</button>';
    }).join('');
  }

  var lastViewKey = '';
  var renderedView = '';
  var VIEW_ORDER = ['dash', 'services', 'costs', 'reminders', 'reports', 'garage'];

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function viewHtml(v, view) {
    if (view === 'services') return renderServices(v);
    if (view === 'costs') return renderCosts(v);
    if (view === 'reminders') return renderReminders(v);
    if (view === 'reports') return renderReports(v);
    if (view === 'garage') return renderGarage(v);
    return renderDashboard(v);
  }

  // Section body only: the top bar, rail and tab bar stay in place, so a
  // section switch never rebuilds the glass chrome around the content.
  function renderContent(v) {
    var main = $('main');
    if (!main) return;
    if (!v) {
      lastViewKey = 'onboard';
      renderedView = '';
      currentScrollKey = 'onboard';
      syncNativeView('');
      main.innerHTML = renderOnboarding();
      updateBackHandled();
      return;
    }
    var view = state.view;
    if (renderedView && renderedView !== view) announce(viewAnnounceName(view));
    renderedView = view;
    noticeView();
    noticeScroll();
    main.innerHTML = viewHtml(v, view);
    layoutServiceLine();
    var key = view + '|' + v.id;
    currentScrollKey = key;
    if (key !== lastViewKey) {
      lastViewKey = key;
      var y = uiState.scroll[key] || 0;
      try { window.scrollTo(0, y); } catch (err) { /* ignore */ }
    }
    tabGlass.lastScrollY = window.pageYOffset || 0;
    setTabCompact(false);
    syncNativeView(view);
    updateSyncStatusDom();
    updateBackHandled();
  }

  function renderChrome(v) {
    renderSidebar(v);
    renderMobileTop(v);
    renderTabbar(v);
    renderRail(v);
  }

  function renderNow() {
    var v = currentVehicle();
    renderChrome(v);
    renderContent(v);
  }

  function render() {
    renderNow();
  }

  // Active states in the HTML tab bar and rail, toggled in place so existing
  // nodes (and keyboard focus) survive the switch.
  function syncNavActive(view) {
    var items = document.querySelectorAll('.tab-item[data-view], .rail-item[data-view]');
    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var id = item.getAttribute('data-view');
      var on = id === view;
      var was = item.classList.contains('active');
      item.classList.toggle('active', on);
      if (on) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
      if (was !== on) {
        var pair = SECTION_ICON[id] || SECTION_ICON.dash;
        var svg = item.querySelector('svg.ic');
        if (svg) svg.innerHTML = ICONS[on ? pair[1] : pair[0]] || '';
      }
    }
    alignTabLens(tabActiveIndex(), false);
  }

  // Section and vehicle switches: one short fade with a 6px nudge in the
  // direction of travel, no scale or bounce. `full` also refreshes the chrome
  // (vehicle changes); section switches leave it alone.
  function renderFluid(full) {
    var v = currentVehicle();
    var view = state.view;
    var dir = 0;
    if (v && renderedView && renderedView !== view) {
      var from = VIEW_ORDER.indexOf(renderedView);
      var to = VIEW_ORDER.indexOf(view);
      if (from >= 0 && to >= 0 && from !== to) dir = to > from ? 1 : -1;
    }
    if (v) syncNavActive(view);
    var main = $('main');
    if (main && !reducedMotion()) main.style.setProperty('--vt-x', (dir * 6) + 'px');
    if (full || !v) renderChrome(v);
    renderContent(v);
    if (main && v && !reducedMotion()) {
      main.classList.remove('view-enter');
      void main.offsetWidth;
      main.classList.add('view-enter');
    }
  }

  // Native Mac rail (see glass.rs) calls this; the page hides its HTML rail
  // under html.native-glass and keeps the 84px content offset.
  window.__gloveskyNative = {
    nav: function (view) {
      if (VIEW_ORDER.indexOf(view) < 0) return;
      if (view === state.view) return;
      state.view = view;
      renderFluid();
    }
  };

  var lastNativeView = null;
  function syncNativeView(view) {
    if (lastNativeView === view) return;
    lastNativeView = view;
    if (!window.ipc || typeof window.ipc.postMessage !== 'function') return;
    if (!document.documentElement.classList.contains('native-glass')) return;
    window.ipc.postMessage(JSON.stringify({ action: 'view', view: view || '' }));
  }

  function addButton(type, label) {
    return '<button class="btn btn-primary" data-act="add" data-type="' + type + '">' + icon('plus') + '<span>' + esc(label) + '</span></button>';
  }

  function emptyCard(iconName, title, text, btnLabel, btnType) {
    return '<div class="card"><div class="empty">' +
      '<div class="empty-ic">' + icon(iconName) + '</div>' +
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(text) + '</p>' +
      (btnLabel ? '<button class="btn btn-primary" data-act="add" data-type="' + btnType + '">' + icon('plus') + '<span>' + esc(btnLabel) + '</span></button>' : '') +
    '</div></div>';
  }

  // ---------- onboarding ----------

  function renderOnboarding() {
    return '<div class="onboard">' +
      '<div class="onboard-rule"></div>' +
      '<h1>The service book your car deserves.</h1>' +
      '<p class="onboard-lead">Log what gets done, get reminded before insurance, registration and service fall due, and see what the vehicle really costs, per day and per kilometre. No account, no ads, no subscription.</p>' +
      '<div class="onboard-actions">' +
        '<button class="btn btn-primary" data-act="add" data-type="vehicle">' + icon('plus') + 'Add your vehicle</button>' +
        '<button class="btn btn-ghost" data-act="import-drivvo">' + icon('upload') + 'Import from Drivvo</button>' +
        '<button class="btn btn-ghost" data-act="import-fuelio">' + icon('upload') + 'Import from Fuelio</button>' +
        '<button class="btn btn-ghost" data-act="import">' + icon('upload') + 'Import a backup</button>' +
      '</div>' +
      '<ul class="onboard-points">' +
        '<li><span class="row-ic petrol">' + icon('wrench') + '</span><div><b>Service history</b><span>Oil changes, tires, brakes, each with date, odometer, shop and cost, kept for as long as you own the vehicle.</span></div></li>' +
        '<li><span class="row-ic copper">' + icon('bell') + '</span><div><b>Reminders that know your mileage</b><span>Tax, insurance, registration and service, by date or odometer, with a heads-up before they are due.</span></div></li>' +
        '<li><span class="row-ic slate">' + icon('chart') + '</span><div><b>Reports without spreadsheets</b><span>Cost, income and balance for any period, per day and per kilometre, with a month-by-month chart.</span></div></li>' +
      '</ul>' +
    '</div>';
  }

  // ---------- dashboard ----------

  function odoSourceText(v, curOdo) {
    var best = null;
    C.entriesOfVehicle(state.doc.records, v.id).forEach(function (r) {
      if (Number(r.odometer) === curOdo && (!best || String(r.date) > String(best.date))) best = r;
    });
    if (best) return 'Last reading on ' + C.fmtDate(best.date);
    return 'From the initial reading';
  }

  function linePos(x, start, span) {
    return 2 + Math.max(0, Math.min(1, (Number(x) - start) / span)) * 96;
  }

  // The Service Line: the odometer as a route — past services are stops already
  // passed, odometer reminders are the next stops ahead of "now".
  function serviceLineHtml(v, recs, curOdo, tracked, extraHtml) {
    var u = unitOf(v);
    var start = C.startingOdometer(recs, v);
    var dues = C.activeReminders(recs, v.id).filter(function (r) { return Number(r.dueOdometer) > 0; }).slice().sort(function (a, b) {
      return Number(a.dueOdometer) - Number(b.dueOdometer);
    });
    var end = curOdo;
    dues.forEach(function (r) { if (Number(r.dueOdometer) > end) end = Number(r.dueOdometer); });
    var span = Math.max(1, end - start);
    function pos(x) { return linePos(x, start, span); }

    var services = C.entriesOfType(recs, v.id, 'service').filter(function (r) { return Number(r.odometer) > 0; }).sort(function (a, b) {
      return Number(a.odometer) - Number(b.odometer);
    });
    if (services.length > 24) services = services.slice(services.length - 24);

    var lineStops = services.map(function (r) {
      return { kind: 'service', id: r.id, pos: pos(r.odometer), title: entryTitle(r), meta: C.group(Number(r.odometer), 0) + ' ' + u };
    });

    var firstDue = dues.length ? dues[0] : null;
    dues.slice(0, 6).forEach(function (r) {
      var st = C.reminderStatus(r, v, curOdo, today());
      lineStops.push({
        kind: 'reminder', id: r.id, pos: pos(r.dueOdometer),
        title: r.title || r.kind || 'Reminder',
        meta: C.group(Number(r.dueOdometer), 0) + ' ' + u + ' · ' + st.reasons.join(' · '),
        overdue: st.state === 'overdue'
      });
    });

    var nextLabel = '';
    if (firstDue) {
      var labelPos = Math.min(88, Math.max(12, pos(firstDue.dueOdometer)));
      var labelEdge = labelPos > 66 ? ' end' : labelPos < 34 ? ' start' : '';
      nextLabel = '<span class="stop-label' + labelEdge + '" style="left:' + labelPos.toFixed(1) + '%">' + esc(firstDue.title || firstDue.kind || 'Reminder') + ' · ' + C.group(Number(firstDue.dueOdometer), 0) + ' ' + u + '</span>';
    }

    var nowPos = pos(curOdo).toFixed(1);
    lineState = { stops: lineStops, nowPos: pos(curOdo) };
    var lastSvc = services.length ? services[services.length - 1] : null;
    var lineSummary = 'Odometer route from ' + C.group(start, 0) + ' to ' + C.group(end, 0) + ' ' + u + '. Now ' + C.group(curOdo, 0) + ' ' + u + '.' +
      (lastSvc ? ' Last service ' + entryTitle(lastSvc) + ' at ' + C.group(Number(lastSvc.odometer), 0) + ' ' + u + '.' : '') +
      (firstDue ? ' Next due ' + (firstDue.title || firstDue.kind || 'Reminder') + ' at ' + C.group(Number(firstDue.dueOdometer), 0) + ' ' + u + '.' : '');

    var nextDueHtml = '';
    if (firstDue) {
      var nst = C.reminderStatus(firstDue, v, curOdo, today());
      nextDueHtml = '<span>Next <b>' + esc(firstDue.title || firstDue.kind || 'Reminder') + '</b> at ' + C.group(Number(firstDue.dueOdometer), 0) + ' ' + u + ' · ' + esc(nst.reasons.join(' · ')) + '</span>';
    }

    return '<section class="line-panel" aria-label="Current odometer ' + C.group(curOdo, 0) + ' ' + u + '">' +
      '<div class="line-top">' +
        '<div><div class="line-label">Current odometer</div>' +
        '<div class="line-value"><span class="num">' + C.group(curOdo, 0) + '</span><span class="line-unit">' + u + '</span></div></div>' +
        '<div class="line-vehicle">' + esc(vehicleLine(v)) + '</div>' +
      '</div>' +
      '<div class="line-track" role="group" aria-label="' + esc(lineSummary) + '">' +
        '<span class="line-base"></span>' +
        '<span class="line-past" style="width:' + nowPos + '%"></span>' +
        '<span class="line-future" style="left:' + nowPos + '%"></span>' +
        '<div class="line-stops" data-line-stops></div>' + nextLabel +
        '<span class="stop stop-now" style="left:' + nowPos + '%" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="line-foot"><span>' + esc(odoSourceText(v, curOdo)) + '</span>' + nextDueHtml + '</div>' +
      (extraHtml || '') +
    '</section>';
  }

  // Stops closer than the tap-target gap share one numbered stop, so the route
  // never hides a stop under its neighbour; opening the group lists each record.
  var LINE_STOP_GAP = 26;

  function lineStopButtonHtml(s, leftPct) {
    var cls = s.kind === 'reminder' ? 'stop stop-due' + (s.overdue ? ' is-overdue' : '') : 'stop stop-past';
    var label = s.title + ' · ' + s.meta;
    var left = typeof leftPct === 'number' ? leftPct : s.pos;
    return '<button type="button" class="' + cls + '" style="left:' + left.toFixed(2) + '%" data-act="edit" data-type="' + s.kind + '" data-id="' + esc(s.id) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"></button>';
  }

  function layoutServiceLine() {
    var host = document.querySelector('[data-line-stops]');
    if (!host || !lineState) return;
    var width = host.getBoundingClientRect().width;
    var stops = lineState.stops.slice().sort(function (a, b) { return a.pos - b.pos; });
    var groups = [];
    lineGroups = [];
    var html = '';
    if (!(width > 0)) {
      stops.forEach(function (s) { html += lineStopButtonHtml(s); });
    } else {
      var nowPx = (lineState.nowPos / 100) * width;
      stops.forEach(function (s) {
        var px = (s.pos / 100) * width;
        var last = groups[groups.length - 1];
        var crossesNow = last && ((last.lastPx <= nowPx) !== (px <= nowPx));
        if (last && !crossesNow && px - last.lastPx <= LINE_STOP_GAP) {
          last.items.push(s);
          last.sumPx += px;
          last.lastPx = px;
        } else {
          groups.push({ items: [s], sumPx: px, lastPx: px });
        }
      });
      var lastCenterPx = -Infinity;
      groups.forEach(function (g) {
        var hasPast = g.items.some(function (s) { return s.pos <= lineState.nowPos + 0.01; });
        var px = g.items.length === 1 ? g.sumPx : g.sumPx / g.items.length;
        if (hasPast && px > nowPx - 18) px = Math.max(nowPx - 18, lastCenterPx + LINE_STOP_GAP);
        if (!hasPast && px < nowPx + 18) px = Math.min(nowPx + 18, width - 8);
        px = Math.max(8, Math.min(width - 8, px));
        lastCenterPx = px;
        if (g.items.length === 1) {
          html += lineStopButtonHtml(g.items[0], (px / width) * 100);
          return;
        }
        lineGroups.push(g);
        var first = g.items[0], last = g.items[g.items.length - 1];
        var span = first.meta.split(' · ')[0] + ' to ' + last.meta.split(' · ')[0];
        var label = plural(g.items.length, 'stop') + ' close together, ' + span;
        html += '<button type="button" class="stop stop-group" style="left:' + ((px / width) * 100).toFixed(2) + '%" data-act="stop-group" data-group="' + (lineGroups.length - 1) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"><span class="stop-count">' + g.items.length + '</span></button>';
      });
    }
    host.innerHTML = html;
  }

  function openStopGroup(g) {
    if (!g) return;
    var rows = g.items.map(function (s) {
      return '<button type="button" class="menu-item" data-act="edit" data-type="' + s.kind + '" data-id="' + esc(s.id) + '">' +
        '<span><span class="t">' + esc(s.title) + '</span><span class="d">' + esc(s.meta) + '</span></span>' +
      '</button>';
    }).join('');
    openModal({
      title: plural(g.items.length, 'stop') + ' close together',
      body: '<p class="modal-msg">These sit next to each other on the odometer line. Pick one to open it.</p><div class="menu-list">' + rows + '</div>',
      narrow: true,
      hideFoot: true,
      focusSelector: '.menu-item'
    });
  }

  function statCellHtml(label, value, foot, cls) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div><div class="stat-value' + (cls ? ' ' + cls : '') + '">' + value + '</div><div class="stat-foot">' + esc(foot) + '</div></div>';
  }

  function checkItemHtml(rem, status, v) {
    var due = [];
    if (rem.dueDate) due.push(C.fmtDate(rem.dueDate));
    if (rem.dueOdometer) due.push(C.group(Number(rem.dueOdometer), 0) + ' ' + C.distanceUnit(v));
    var meta = (due.length ? due.join(' · ') + ' · ' : '') + status.reasons.join(' · ');
    var cls = status.state === 'overdue' ? ' overdue' : status.state === 'soon' ? ' soon' : '';
    return '<div class="check-item s-' + status.state + '">' +
      '<span class="check-dot"></span>' +
      '<button class="check-main" data-act="edit" data-type="reminder" data-id="' + esc(rem.id) + '">' +
        '<span class="check-title">' + esc(rem.title || rem.kind || 'Reminder') + '</span>' +
        '<span class="check-meta' + cls + '">' + esc(meta) + '</span>' +
      '</button>' +
      (rem.active !== false ? '<button class="check-btn" data-act="done" data-id="' + esc(rem.id) + '" aria-label="Mark done" title="Mark done">' + icon('check') + '</button>' : '') +
    '</div>';
  }

  function chartPeekHtml(v, recs, t) {
    var months = C.monthTotals(recs, v.id, 6, t);
    var max = 1, total = 0;
    months.forEach(function (m) { if (m.cost > max) max = m.cost; total += m.cost; });
    var cols = months.map(function (m) {
      var h = m.cost > 0 ? Math.max(6, Math.round(m.cost / max * 100)) : 0;
      var segs = '';
      if (m.cost > 0) {
        if (m.services > 0) segs += '<i class="peek-s" style="flex-grow:' + m.services + '"></i>';
        if (m.expenses > 0) segs += '<i class="peek-e" style="flex-grow:' + m.expenses + '"></i>';
        if (!segs) segs = '<i class="peek-s" style="flex-grow:1"></i>';
      }
      return '<div class="peek-col" title="' + esc(m.label + ' ' + m.year + ' — ' + money(m.cost)) + '">' +
        '<span class="peek-plot">' + (h ? '<span class="peek-bar" style="height:' + h + '%">' + segs + '</span>' : '<span class="peek-bar zero"></span>') + '</span>' +
        '<span class="peek-label">' + esc(m.label) + '</span></div>';
    }).join('');
    return '<div class="card bento-card bento-peek">' +
      '<div class="card-head"><h2>Cost, 6 months</h2><span class="spacer"></span><button class="link-btn" data-act="nav" data-view="reports">Reports</button></div>' +
      '<div class="peek-body"><div class="peek-cols" role="img" aria-label="Monthly cost for the last six months">' + cols + '</div>' +
      '<p class="peek-foot">Six-month total <b>' + money(total) + '</b></p></div>' +
    '</div>';
  }

  function entryRowHtml(r, v, chevron) {
    var look = entryLook(r);
    var u = unitOf(v);
    var parts = [];
    var title;
    if (r.type === 'service') {
      title = entryTitle(r);
      var sum = C.serviceSummary(r);
      if (sum && sum !== title) parts.push(sum);
      if (r.date) parts.push(C.fmtDate(r.date));
      if (Number(r.odometer) > 0) parts.push(C.group(Number(r.odometer), 0) + ' ' + u);
      if (r.place) parts.push(r.place);
    } else {
      title = entryTitle(r);
      if (r.date) parts.push(C.fmtDate(r.date));
      if (Number(r.odometer) > 0) parts.push(C.group(Number(r.odometer), 0) + ' ' + u);
      if (r.notes) parts.push(r.notes);
    }
    var isIncome = r.type === 'income';
    var amt = C.recordAmount(r);
    return '<button class="row" data-act="edit" data-type="' + r.type + '" data-id="' + esc(r.id) + '">' +
      '<span class="row-ic ' + look.cls + '">' + icon(look.icon) + '</span>' +
      '<span class="row-main"><span class="row-title">' + esc(title) + '</span><span class="row-meta">' + esc(parts.join(' · ')) + '</span></span>' +
      '<span class="row-right"><span class="row-amount' + (isIncome ? ' good' : '') + '">' + (isIncome ? '+' : '') + money(amt) + '</span>' +
      (chevron ? '<span class="row-chevron">' + icon('chevronRight', 'ic-sm') + '</span>' : '') + '</span>' +
    '</button>';
  }

  function reminderCardHtml(rem, status, v, withDone) {
    var look = rem.kind === 'Service' ? { cls: 'petrol', icon: serviceIcon(rem) } : kindLook(rem.kind);
    var dueParts = [];
    if (rem.dueDate) dueParts.push(C.fmtDate(rem.dueDate));
    if (rem.dueOdometer) dueParts.push(C.group(Number(rem.dueOdometer), 0) + ' ' + C.distanceUnit(v));
    var leftCls = status.state === 'overdue' ? 'overdue' : status.state === 'soon' ? 'soon' : 'ok';
    var leftText = status.reasons.join(' · ');
    if (rem.active === false) {
      leftText = rem.lastDoneAt ? 'Completed ' + C.fmtDate(rem.lastDoneAt) : 'Archived';
    }
    var pillCls = status.state === 'done' ? 'ok' : status.state;
    return '<div class="rem s-' + status.state + '" data-rem-id="' + esc(rem.id) + '">' +
      '<button class="rem-open" data-act="edit" data-type="reminder" data-id="' + esc(rem.id) + '">' +
        '<span class="row-ic ' + look.cls + '">' + icon(look.icon) + '</span>' +
        '<span class="rem-main">' +
          '<span class="rem-title">' + esc(rem.title || rem.kind || 'Reminder') + '</span>' +
          '<span class="rem-due">' + (dueParts.length ? esc(dueParts.join(' · ')) : 'No date or odometer set') + '</span>' +
          '<span class="rem-left ' + leftCls + '">' + icon('clock', 'ic-sm') + '<span>' + esc(leftText) + '</span></span>' +
        '</span>' +
      '</button>' +
      '<div class="rem-actions">' +
        (withDone && rem.active !== false ? '<button class="btn-done" data-act="done" data-id="' + esc(rem.id) + '" aria-label="Mark done" title="Mark done">' + icon('check') + '<span>Done</span></button>' : '') +
        '<span class="pill ' + pillCls + '">' + (rem.active === false ? 'Done' : status.label) + '</span>' +
      '</div>' +
    '</div>';
  }

  function renderDashboard(v) {
    var recs = state.doc.records;
    var u = unitOf(v);
    var t = today();
    var curOdo = C.latestOdometer(recs, v);
    var startOdo = C.startingOdometer(recs, v);
    var tracked = Math.max(0, curOdo - startOdo);
    var monthB = C.periodBounds('month', t);
    var mTot = C.totals(recs, v.id, monthB.from, monthB.to);
    var allTot = C.totals(recs, v.id);
    var costPer = tracked > 0 ? allTot.cost / tracked : null;

    var stats = '<div class="line-stats">' +
      statCellHtml('Spent this month', money(mTot.cost), 'Services\u00A0' + money(mTot.services) + ', other\u00A0' + money(mTot.expenses), 'cost') +
      statCellHtml('Income this month', money(mTot.income), 'Balance ' + money(mTot.balance), 'income') +
      statCellHtml('Cost per ' + u, costPer == null ? '—' : money(costPer), 'All time', '') +
      statCellHtml('Distance tracked', C.group(tracked, 0) + ' ' + u, 'Since ' + C.group(startOdo, 0) + ' ' + u, '') +
    '</div>';

    var sorted = C.sortReminders(recs, v, t);
    var due = sorted.filter(function (x) { return x.status.state === 'overdue' || x.status.state === 'soon'; }).slice(0, 4);
    var dueList = due.length ? due : sorted.slice(0, 1);
    var dueHtml;
    if (dueList.length) {
      dueHtml = '<div class="check-list">' + dueList.map(function (x) { return checkItemHtml(x.reminder, x.status, v); }).join('') + '</div>';
    } else {
      dueHtml = '<div class="card-pad"><p class="footnote">No reminders yet. Set one for your next oil change or insurance renewal, by date, by odometer, or both. <button class="link-btn" data-act="add" data-type="reminder">Add a reminder</button></p></div>';
    }

    var recent = C.timeline(recs, v.id).slice(0, 5);
    var recentHtml = recent.length
      ? '<div class="rows">' + recent.map(function (r) { return entryRowHtml(r, v, true); }).join('') + '</div>'
      : '<div class="empty"><div class="empty-ic">' + icon('wrench') + '</div><h3>Nothing logged yet</h3><p>Start with the last service you had done: date, odometer, shop and what it cost.</p><button class="btn btn-primary" data-act="add" data-type="service">' + icon('plus') + '<span>Log a service</span></button></div>';

    return '<div class="page-head"><div><h1>Dashboard</h1><p class="page-sub">The month at a glance, and what needs attention.</p></div>' +
      '<div class="page-actions"><button class="btn btn-primary" data-act="add-menu">' + icon('plus') + '<span>Add</span></button></div></div>' +
      '<div class="bento">' +
        serviceLineHtml(v, recs, curOdo, tracked, stats) +
        '<div class="card bento-card bento-due"><div class="card-head"><h2>Needs attention</h2><span class="spacer"></span><button class="link-btn" data-act="nav" data-view="reminders">All reminders</button></div>' + dueHtml + '</div>' +
        '<div class="card bento-card bento-recent"><div class="card-head"><h2>Recent</h2><span class="spacer"></span><button class="link-btn" data-act="nav" data-view="services">All services</button></div>' + recentHtml + '</div>' +
        chartPeekHtml(v, recs, t) +
        fuelCardHtml(v, recs, t) +
      '</div>';
  }

  // ---------- services ----------

  function renderServices(v) {
    var recs = state.doc.records;
    var list = C.entriesOfType(recs, v.id, 'service').sort(newestFirst);
    var total = 0;
    list.forEach(function (r) { total += C.serviceTotal(r); });
    var head = '<div class="page-head"><div><h1>Services</h1><p class="page-sub">Oil changes, tires, brakes and every visit: date, odometer, place and cost, kept as your service history.</p></div>' +
      '<div class="page-actions">' + addButton('service', 'Add service') + '</div></div>';
    if (!list.length) {
      return head + emptyCard('wrench', 'No services logged yet', 'Start with the last service you had done — the date, odometer and shop. It becomes your service history for as long as you own the vehicle.', 'Log a service', 'service');
    }
    return head +
      '<p class="summary-line"><b>' + plural(list.length, 'service') + '</b> · <b>' + money(total) + '</b> total</p>' +
      '<div class="card"><div class="rows">' + list.map(function (r) { return entryRowHtml(r, v, true); }).join('') + '</div></div>';
  }

  // ---------- costs & income ----------

  function renderCosts(v) {
    var recs = state.doc.records;
    var tab = state.costsTab === 'income' ? 'income' : (state.costsTab === 'fuel' ? 'fuel' : 'costs');
    var t = today();
    var fillCount = C.fuelEntries(recs, v.id).length;
    var expenseAll = C.entriesOfType(recs, v.id, 'expense');
    var nonFuel = expenseAll.filter(function (r) { return r.category !== 'Fuel'; });
    var incomeCount = C.entriesOfType(recs, v.id, 'income').length;

    var seg = '<div class="seg" role="group" aria-label="Fuel, costs or income">' +
      '<button class="' + (tab === 'fuel' ? 'active' : '') + '" data-act="costs-tab" data-tab="fuel" aria-pressed="' + (tab === 'fuel') + '">Fuel <span class="count">' + fillCount + '</span></button>' +
      '<button class="' + (tab === 'costs' ? 'active' : '') + '" data-act="costs-tab" data-tab="costs" aria-pressed="' + (tab === 'costs') + '">Costs <span class="count">' + nonFuel.length + '</span></button>' +
      '<button class="' + (tab === 'income' ? 'active' : '') + '" data-act="costs-tab" data-tab="income" aria-pressed="' + (tab === 'income') + '">Income <span class="count">' + incomeCount + '</span></button>' +
    '</div>';

    var title, sub, actionBtn;
    if (tab === 'fuel') {
      title = 'Fuel';
      sub = 'Fill-ups, tank economy and what each kilometre costs.';
      actionBtn = addButton('fuel', 'Log fill-up');
    } else if (tab === 'income') {
      title = 'Income';
      sub = 'Rideshare, delivery, reimbursements \u2014 anything that offsets the vehicle.';
      actionBtn = addButton('income', 'Add income');
    } else {
      title = 'Costs';
      sub = 'What was not a service visit or a fill-up: insurance, registration, tolls, parking, fines.';
      actionBtn = addButton('expense', 'Add cost');
    }
    var head = '<div class="page-head"><div><h1>' + title + '</h1><p class="page-sub">' + esc(sub) + '</p></div>' +
      '<div class="page-actions">' + actionBtn + '</div></div>';

    if (tab === 'fuel') return head + seg + '<div class="mt-12">' + renderFuelBody(v) + '</div>';

    var list = (tab === 'income' ? C.entriesOfType(recs, v.id, 'income') : nonFuel).sort(newestFirst);
    var monthB = C.periodBounds('month', t);
    var yearB = C.periodBounds('year', t);
    var mTot = C.totals(recs, v.id, monthB.from, monthB.to);
    var yTot = C.totals(recs, v.id, yearB.from, yearB.to);
    var mVal = 0, yVal = 0;
    if (tab === 'income') {
      mVal = mTot.income;
      yVal = yTot.income;
    } else {
      nonFuel.forEach(function (r) {
        if (!r.date) return;
        if (r.date >= monthB.from && r.date <= monthB.to) mVal += C.recordAmount(r);
        if (r.date >= yearB.from && r.date <= yearB.to) yVal += C.recordAmount(r);
      });
    }
    var summary = '<p class="summary-line">This month <b>' + money(mVal) + '</b> · This year <b>' + money(yVal) + '</b></p>';
    var emptyText = tab === 'income'
      ? 'Track rideshare or delivery earnings, reimbursements, anything that offsets the car. They feed the balance and income charts in Reports.'
      : 'Insurance, registration, tax, tolls, parking, fines, accessories \u2014 log them here so Reports shows the true cost. Fuel lives in its own tab.';
    var emptyBtn = tab === 'income' ? 'Add income' : 'Add cost';
    var body = list.length
      ? '<div class="card"><div class="rows">' + list.map(function (r) { return entryRowHtml(r, v, true); }).join('') + '</div></div>'
      : emptyCard('receipt', tab === 'income' ? 'No income logged yet' : 'No costs logged yet', emptyText, emptyBtn, tab === 'income' ? 'income' : 'expense');
    return head + seg + '<div class="mt-12">' + summary + body + '</div>';
  }

  // ---------- fuel (fill-ups, economy, stations, Fuelio import) ----------

  function normalizeFavoriteStations(list) {
    var out = [];
    var seen = {};
    (Array.isArray(list) ? list : []).forEach(function (name) {
      var s = String(name == null ? '' : name).trim();
      if (!s) return;
      var k = s.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      if (out.length < 200) out.push(s);
    });
    return out;
  }

  function normalizeOdoMode(mode) { return mode === 'total' ? 'total' : 'trip'; }
  function normalizeCountryCode(code) {
    var s = String(code == null ? '' : code).trim().toUpperCase();
    if (s === 'ALL') return 'ALL';
    return /^[A-Z]{2}$/.test(s) ? s : '';
  }

  function favoriteStationsList() {
    return normalizeFavoriteStations(state.mode === 'server' ? state.prefs.favoriteStations : state.doc.settings.favoriteStations);
  }

  function isFavoriteStation(name) {
    var k = String(name || '').trim().toLowerCase();
    if (!k) return false;
    return favoriteStationsList().some(function (s) { return s.toLowerCase() === k; });
  }

  function toggleFavoriteStation(name) {
    var s = String(name || '').trim();
    if (!s) return false;
    var list = favoriteStationsList();
    var k = s.toLowerCase();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].toLowerCase() === k) { idx = i; break; }
    var added = idx < 0;
    if (added) list.unshift(s); else list.splice(idx, 1);
    state.prefs.favoriteStations = list;
    state.doc.settings.favoriteStations = list;
    savePrefs();
    return added;
  }

  function mergeFavoriteStations(names) {
    var list = favoriteStationsList();
    var seen = {};
    list.forEach(function (s) { seen[s.toLowerCase()] = true; });
    var added = 0;
    (names || []).forEach(function (name) {
      var s = String(name == null ? '' : name).trim();
      if (!s) return;
      var k = s.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      list.push(s);
      added++;
    });
    if (added) {
      state.prefs.favoriteStations = list;
      state.doc.settings.favoriteStations = list;
      savePrefs();
    }
    return added;
  }

  function localeRegion() {
    var lang = '';
    try {
      lang = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    } catch (e) { lang = ''; }
    var m = /[-_]([A-Za-z]{2})$/.exec(String(lang));
    return m ? m[1].toUpperCase() : '';
  }

  function stationData() {
    var d = window.GloveskyStations;
    if (!d || !Array.isArray(d.brands)) return { popular: [], regional: {}, brands: [] };
    return d;
  }

  function recentStationsFor(v) {
    var out = [];
    var seen = {};
    if (!v) return out;
    var entries = C.fuelEntries(state.doc.records, v.id).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
        ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
    });
    for (var i = 0; i < entries.length && out.length < 10; i++) {
      var s = String(entries[i].station || '').trim();
      if (!s) continue;
      var k = s.toLowerCase();
      if (seen[k]) continue;
      seen[k] = true;
      out.push(s);
    }
    return out;
  }

  function fuelTypeSelectHtml(selected) {
    var groups = C.FUEL_TYPE_GROUPS || [];
    var cur = String(selected == null ? '' : selected).trim();
    var known = false;
    var opts = '';
    if (!cur) opts += '<option value="" selected>Select fuel type</option>';
    groups.forEach(function (g) {
      opts += '<optgroup label="' + esc(g.label) + '">';
      g.options.forEach(function (o) {
        var sel = o === cur;
        if (sel) known = true;
        opts += '<option value="' + esc(o) + '"' + (sel ? ' selected' : '') + '>' + esc(o) + '</option>';
      });
      opts += '</optgroup>';
    });
    if (cur && !known) opts = '<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>' + opts;
    return opts;
  }

  function stationCountryCode() {
    var pref = normalizeCountryCode(state.prefs.stationCountry);
    var data = stationData();
    var countries = data.countries || {};
    if (pref === 'ALL') return 'ALL';
    if (pref && countries[pref]) return pref;
    if (!pref) {
      var loc = localeRegion();
      if (loc && countries[loc]) return loc;
      try {
        var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        if (tz === 'Asia/Manila' && countries.PH) return 'PH';
      } catch (e) { /* ignore */ }
    }
    return 'ALL';
  }

  function stationCountryOptionsHtml(selected) {
    var data = stationData();
    var countries = data.countries || {};
    var list = [];
    Object.keys(countries).forEach(function (code) {
      list.push([code, countries[code].name || code]);
    });
    list.sort(function (a, b) { return a[1].localeCompare(b[1]); });
    var html = '';
    list.forEach(function (it) {
      html += '<option value="' + esc(it[0]) + '"' + (it[0] === selected ? ' selected' : '') + '>' + esc(it[1]) + '</option>';
    });
    html += '<option value="ALL"' + (selected === 'ALL' ? ' selected' : '') + '>Worldwide (all brands)</option>';
    return html;
  }

  var STATION_OTHER = '__other__';

  function stationListsFor(v) {
    var data = stationData();
    var code = stationCountryCode();
    var country = code !== 'ALL' && data.countries ? data.countries[code] : null;
    var countryBrands = country && Array.isArray(country.brands) ? country.brands : [];
    return {
      country: country,
      countryName: country ? (country.name || code) : '',
      brands: country ? countryBrands : (data.popular || []),
      favorites: favoriteStationsList(),
      recents: recentStationsFor(v)
    };
  }

  // True for a listed brand in the chosen country (or worldwide popular),
  // so switching to "Other station" starts from an empty box instead of a brand.
  function stationIsBrand(name, v) {
    var k = String(name || '').trim().toLowerCase();
    if (!k) return false;
    var brands = stationListsFor(v).brands;
    for (var i = 0; i < brands.length; i++) {
      if (String(brands[i] == null ? '' : brands[i]).trim().toLowerCase() === k) return true;
    }
    return false;
  }

  // The station dropdown for the chosen country: recent and favorite stations
  // on top, then that country's brands (popular worldwide for ALL), plus an
  // "Other station" choice that reveals the free-text input.
  function stationPickHtml(selected, v) {
    var cur = String(selected == null ? '' : selected).trim();
    var curKey = cur.toLowerCase();
    var lists = stationListsFor(v);
    var favSet = {};
    lists.favorites.forEach(function (s) { favSet[s.toLowerCase()] = true; });
    var seen = {};
    var found = false;
    var html = '<option value=""' + (cur ? '' : ' selected') + '>No station</option>';

    function group(label, list) {
      var items = [];
      for (var i = 0; i < list.length; i++) {
        var name = String(list[i] == null ? '' : list[i]).trim();
        if (!name) continue;
        var k = name.toLowerCase();
        if (seen[k]) continue;
        seen[k] = true;
        if (k === curKey) found = true;
        items.push(name);
      }
      if (!items.length) return '';
      return '<optgroup label="' + esc(label) + '">' + items.map(function (name) {
        var k = name.toLowerCase();
        return '<option value="' + esc(name) + '"' + (k === curKey ? ' selected' : '') + '>' +
          esc(name) + (favSet[k] ? ' \u2605' : '') + '</option>';
      }).join('') + '</optgroup>';
    }

    html += group('Recent', lists.recents);
    html += group('Favorites', lists.favorites);
    html += group(lists.country ? lists.countryName + ' stations' : 'Popular worldwide', lists.brands);
    if (cur && !found) {
      html += '<optgroup label="Current"><option value="' + esc(cur) + '" selected>' + esc(cur) + '</option></optgroup>';
    }
    html += '<option value="' + STATION_OTHER + '">Other station\u2026</option>';
    return html;
  }

  function fmtKmPerL(n) {
    return (n == null || !isFinite(n)) ? '\u2014' : C.group(n, 2);
  }

  function fuelBarsHtml(segments, u) {
    if (!segments.length) return '';
    var max = 0;
    segments.forEach(function (s) { if (s.kmPerL > max) max = s.kmPerL; });
    if (!(max > 0)) return '';
    return segments.map(function (s, i) {
      var h = Math.max(10, Math.round(s.kmPerL / max * 100));
      var isLast = i === segments.length - 1;
      var title = C.fmtDate(s.date) + ' \u00b7 ' + fmtKmPerL(s.kmPerL) + ' ' + u + '/L \u00b7 ' + money(s.costPerKm) + '/' + u;
      return '<span class="fuel-bar-col' + (isLast ? ' latest' : '') + '" title="' + esc(title) + '">' +
        '<span class="fuel-bar' + (isLast ? ' latest' : '') + '" style="height:' + h + '%"></span>' +
      '</span>';
    }).join('');
  }

  function fuelLedgerRowHtml(r, v, stats) {
    var u = unitOf(v);
    var vol = Number(r.volume) || 0;
    var hasVol = vol > 0;
    var seg = stats.byId[r.id] || null;
    var title = String(r.station || '').trim() || (hasVol ? (C.isFullFill(r) ? 'Full tank' : 'Partial fill') : 'Fuel cost');
    var meta = [];
    if (r.date) meta.push(C.fmtDate(r.date));
    if (Number(r.odometer) > 0) meta.push(C.group(Number(r.odometer), 0) + ' ' + u);
    if (hasVol) {
      var volText = C.group(vol, 2) + ' L';
      if (Number(r.pricePerUnit) > 0) volText += ' @ ' + money(r.pricePerUnit) + '/L';
      meta.push(volText);
    }
    if (r.fuelType) meta.push(String(r.fuelType));
    if (r.notes) meta.push(String(r.notes));
    var economy = '';
    if (seg) {
      economy = '<span class="fuel-kmpl">' + esc(fmtKmPerL(seg.kmPerL)) + ' ' + esc(u) + '/L</span>' +
        '<span class="fuel-cpk">' + money(seg.costPerKm) + '/' + esc(u) + '</span>';
    } else if (hasVol) {
      economy = '<span class="fuel-kmpl partial">' + (C.isFullFill(r) ? 'Baseline' : 'Partial') + '</span>';
    }
    var editType = hasVol ? 'fuel' : 'expense';
    return '<button class="row fuel-row" data-act="edit" data-type="' + editType + '" data-id="' + esc(r.id) + '">' +
      '<span class="row-ic petrol">' + icon('fuel') + '</span>' +
      '<span class="row-main"><span class="row-title">' + esc(title) + '</span><span class="row-meta">' + esc(meta.join(' \u00b7 ')) + '</span></span>' +
      '<span class="row-right fuel-right"><span class="row-amount">' + money(C.recordAmount(r)) + '</span>' + economy + '</span>' +
    '</button>';
  }

  function renderFuelBody(v) {
    var recs = state.doc.records;
    var u = unitOf(v);
    var stats = C.fuelStats(recs, v);
    if (!stats.entries.length) {
      return emptyCard('fuel', 'No fill-ups logged yet',
        'Log each fill-up with the litres, total cost and odometer. Two full tanks in and Glovesky shows your real ' + u + '/L and cost per ' + u + '.',
        'Log fill-up', 'fuel');
    }
    var hero;
    if (stats.latest) {
      var l = stats.latest;
      hero = '<div class="card fuel-hero-card"><div class="card-pad">' +
        '<div class="fuel-hero">' +
          '<div class="fuel-hero-main">' +
            '<div class="line-label">Last tank \u00b7 ' + esc(C.fmtDate(l.date)) + '</div>' +
            '<div class="fuel-big"><span class="num">' + esc(fmtKmPerL(l.kmPerL)) + '</span><span class="line-unit">' + esc(u) + '/L</span></div>' +
            '<div class="fuel-sub">' + money(l.costPerKm) + '/' + esc(u) + ' \u00b7 ' + C.group(l.distance, 0) + ' ' + esc(u) + ' on ' + C.group(l.volume, 2) + ' L' +
              (l.fills > 1 ? ' \u00b7 ' + l.fills + ' fills' : '') + '</div>' +
          '</div>' +
          (stats.recent.length ? '<div class="fuel-trend" role="img" aria-label="Economy for the last ' + stats.recent.length + ' full tanks">' + fuelBarsHtml(stats.recent, u) + '</div>' : '') +
        '</div>' +
        '<div class="fuel-foot">' +
          '<span>Best <b>' + esc(fmtKmPerL(stats.best && stats.best.kmPerL)) + ' ' + esc(u) + '/L</b></span>' +
          '<span>Average <b>' + esc(fmtKmPerL(stats.avgKmPerL)) + ' ' + esc(u) + '/L</b></span>' +
          '<span>Cost per ' + esc(u) + ' <b>' + (stats.avgCostPerKm == null ? '\u2014' : money(stats.avgCostPerKm)) + '</b></span>' +
          (Number(v.tankCapacity) > 0 ? '<span>Tank <b>' + esc(C.group(Number(v.tankCapacity), 1)) + ' L</b></span>' : '') +
        '</div>' +
        (stats.segments.length ? '' : '<div class="sync-note mt-8">Fill the tank to the top twice and your ' + esc(u) + '/L shows here. Partial fills count toward the next full tank.</div>') +
      '</div></div>';
    } else {
      hero = '<div class="card fuel-hero-card"><div class="card-pad">' +
        '<div class="fuel-hero"><div class="fuel-hero-main">' +
          '<div class="line-label">Tank economy</div>' +
          '<div class="fuel-big"><span class="num">\u2014</span><span class="line-unit">' + esc(u) + '/L</span></div>' +
          '<div class="fuel-sub">Fill the tank to the top twice and the real ' + esc(u) + '/L lands here.</div>' +
        '</div></div>' +
        '<div class="fuel-foot"><span>' + esc(plural(stats.entries.length, 'fill-up')) + ' logged</span></div>' +
      '</div></div>';
    }
    var groups = {};
    var order = [];
    stats.entries.forEach(function (r) {
      var key = String(r.date || '').slice(0, 7) || 'unknown';
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(r);
    });
    order.sort(function (a, b) { return b.localeCompare(a); });
    var ledger = order.map(function (key) {
      var label = 'Earlier';
      if (/^\d{4}-\d{2}$/.test(key)) {
        var m = parseInt(key.slice(5, 7), 10);
        label = (C.MONTHS[m - 1] || key) + ' ' + key.slice(0, 4);
      }
      return '<div class="fuel-month">' + esc(label) + '</div>' +
        '<div class="card"><div class="rows">' + groups[key].map(function (r) { return fuelLedgerRowHtml(r, v, stats); }).join('') + '</div></div>';
    }).join('');
    return hero + ledger;
  }

  function fuelCardHtml(v, recs, t) {
    var stats = C.fuelStats(recs, v);
    if (!stats.entries.length) return '';
    var u = unitOf(v);
    var latest = stats.latest;
    var value = latest ? esc(fmtKmPerL(latest.kmPerL)) + ' <span class="fuel-mini-unit">' + esc(u) + '/L</span>' : '\u2014 <span class="fuel-mini-unit">' + esc(u) + '/L</span>';
    var sub = latest
      ? money(latest.costPerKm) + '/' + u + ' \u00b7 ' + C.group(latest.distance, 0) + ' ' + u + ' on ' + C.group(latest.volume, 2) + ' L'
      : 'Fill the tank to the top twice to see economy.';
    return '<div class="card bento-card bento-fuel">' +
      '<div class="card-head"><h2>Fuel</h2><span class="spacer"></span><button class="link-btn" data-act="costs-tab" data-tab="fuel">All fill-ups</button></div>' +
      '<div class="fuel-mini">' +
        '<div class="fuel-mini-main">' +
          '<div class="line-label">' + (latest ? 'Last tank \u00b7 ' + esc(C.fmtDate(latest.date)) : 'Tank economy') + '</div>' +
          '<div class="fuel-mini-value">' + value + '</div>' +
          '<div class="fuel-sub">' + esc(sub) + '</div>' +
        '</div>' +
        (stats.recent.length ? '<div class="fuel-trend fuel-trend-mini" role="img" aria-label="Recent tank economy">' + fuelBarsHtml(stats.recent.slice(-8), u) + '</div>' : '') +
      '</div>' +
      '<div class="fuel-mini-foot">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="add" data-type="fuel">' + icon('plus') + '<span>Log fill-up</span></button>' +
        '<span class="fuel-mini-note">' + (stats.best ? 'Best ' + esc(fmtKmPerL(stats.best.kmPerL)) + ' ' + esc(u) + '/L \u00b7 ' : '') + esc(plural(stats.entries.length, 'fill-up')) + ' logged</span>' +
      '</div>' +
    '</div>';
  }

  function openFillUpModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var otherRecords = existing ? state.doc.records.filter(function (r) { return r.id !== existing.id; }) : state.doc.records;
    var baseOdo = C.latestOdometer(otherRecords, v);
    var odoMode = existing ? 'total' : normalizeOdoMode(state.prefs.fuelOdoMode);
    var last = null;
    C.fuelEntries(state.doc.records, v.id).forEach(function (r) {
      if (!(Number(r.volume) > 0)) return;
      if (existing && r.id === existing.id) return;
      if (!last || String(r.date || '').localeCompare(String(last.date || '')) > 0 ||
          (r.date === last.date && (Number(r.updatedAt) || 0) >= (Number(last.updatedAt) || 0))) last = r;
    });
    var e = existing || {
      date: today(), odometer: '', volume: '', amount: '', pricePerUnit: '',
      station: last && last.station ? last.station : '',
      fuelType: last && last.fuelType ? last.fuelType : '',
      notes: ''
    };
    var isFull = existing ? C.isFullFill(existing) : true;
    var fuelSel = existing ? String(existing.fuelType || '') : (last && last.fuelType ? String(last.fuelType) : '91');
    var odoPlaceholder = odoMode === 'trip' ? 'e.g. 1.0' : 'e.g. ' + C.group(baseOdo || 52000, 0);
    var body = '<div class="form-grid">' +
      dateField('Date', 'date', e.date || today()) +
      '<div class="field" data-field="odometer">' +
        '<div class="odo-head">' +
          '<label for="f_odometer" id="odoLabel">' + (odoMode === 'trip' ? 'Trip odometer' : 'Odometer') + ' (' + esc(u) + ')</label>' +
          '<select id="f_odoMode" name="odoMode" class="odo-mode" aria-label="Odometer entry mode">' +
            '<option value="trip"' + (odoMode === 'trip' ? ' selected' : '') + '>Trip meter</option>' +
            '<option value="total"' + (odoMode === 'total' ? ' selected' : '') + '>Total odometer</option>' +
          '</select>' +
        '</div>' +
        '<input id="f_odometer" name="odometer" aria-labelledby="odoLabel" inputmode="decimal" autocomplete="off" placeholder="' + esc(odoPlaceholder) + '" value="' + esc(e.odometer === '' || e.odometer == null ? '' : e.odometer) + '">' +
        '<span class="hint" id="odoHint"></span>' +
        '<span class="msg"></span>' +
      '</div>' +
      textField('Price per litre', 'pricePerUnit', e.pricePerUnit === '' || e.pricePerUnit == null ? '' : e.pricePerUnit, 'type="text" inputmode="decimal" placeholder="e.g. 68.20"') +
      textField('Total cost (' + currencySymbol() + ')', 'amount', e.amount === '' || e.amount == null ? '' : e.amount, 'type="text" inputmode="decimal" placeholder="0.00"') +
      fieldWrap('Litres', 'volume', '<input id="f_volume" name="volume" aria-label="Litres" inputmode="decimal" autocomplete="off" placeholder="auto" value="' + esc(e.volume === '' || e.volume == null ? '' : e.volume) + '">') +
      fieldWrap('Fuel type', 'fuelType', '<select id="f_fuelType" name="fuelType" aria-label="Fuel type">' + fuelTypeSelectHtml(fuelSel) + '</select>') +
      '<div class="field span-2" data-field="station">' +
        '<label for="f_stationPick">Gas station (optional)</label>' +
        '<div class="station-pick">' +
          '<select id="f_stationCountry" class="station-country" aria-label="Station country">' + stationCountryOptionsHtml(stationCountryCode()) + '</select>' +
          '<select id="f_stationPick" class="station-select" aria-label="Gas station (optional)">' + stationPickHtml(e.station, v) + '</select>' +
          '<button type="button" class="icon-btn station-star" aria-label="Favorite station" title="Favorite station">' + (isFavoriteStation(e.station) ? '\u2605' : '\u2606') + '</button>' +
        '</div>' +
        '<input id="f_station" name="station" class="station-other" autocomplete="off" aria-label="Station name" placeholder="Type the station name" value="' + esc(e.station || '') + '" hidden>' +
        '<span class="msg"></span>' +
      '</div>' +
      '<label class="checkbox span-2"><input type="checkbox" name="fullTank"' + (isFull ? ' checked' : '') + '> Full tank</label>' +
    '</div>' +
    '<p class="footnote">Price per litre, total cost and litres fill each other in \u2014 type any two (price per litre, then total cost fills in the litres). A full tank closes a tank for ' + esc(u) + '/L; partial fills are saved and count toward the next full tank.</p>' +
    textareaField('Notes (optional)', 'notes', e.notes, 'Receipt number, octane, anything worth remembering\u2026');

    openModal({
      title: existing ? 'Edit fill-up' : 'Log fill-up',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Save fill-up',
      deleteLabel: existing ? 'Delete fill-up' : null,
      focusSelector: '#f_odometer',
      draftKey: 'fillup:' + (existing ? existing.id : 'new'),
      onMount: function (form) {
        var volEl = form.querySelector('#f_volume');
        var amtEl = form.querySelector('#f_amount');
        var pplEl = form.querySelector('#f_pricePerUnit');
        var stationEl = form.querySelector('#f_station');
        var pickEl = form.querySelector('#f_stationPick');
        var starBtn = form.querySelector('.station-star');
        var odoEl = form.querySelector('#f_odometer');
        var modeEl = form.querySelector('#f_odoMode');
        var odoLabel = form.querySelector('#odoLabel');
        var odoHint = form.querySelector('#odoHint');
        var countryEl = form.querySelector('#f_stationCountry');
        function updateOdoHint() {
          var mode = modeEl ? modeEl.value : 'total';
          if (odoLabel) odoLabel.textContent = (mode === 'trip' ? 'Trip odometer' : 'Odometer') + ' (' + u + ')';
          if (odoEl) odoEl.placeholder = mode === 'trip' ? 'e.g. 1.0' : 'e.g. ' + C.group(baseOdo || 52000, 0);
          if (!odoHint) return;
          var baseText = C.group(baseOdo || 0, 0) + ' ' + u;
          if (mode === 'trip') {
            var trip = C.parseNum(odoEl.value);
            if (trip > 0) odoHint.textContent = 'Added to last reading ' + baseText + ' \u2192 total ' + C.group(baseOdo + trip, 0) + ' ' + u;
            else odoHint.textContent = 'Trip since last fill-up; added to last reading ' + baseText;
          } else {
            odoHint.textContent = 'Last reading ' + baseText;
          }
        }
        if (modeEl) {
          modeEl.addEventListener('change', function () {
            state.prefs.fuelOdoMode = normalizeOdoMode(modeEl.value);
            savePrefs();
            odoEl.value = '';
            updateOdoHint();
            try { odoEl.focus(); } catch (e) { /* ignore */ }
          });
        }
        if (odoEl) odoEl.addEventListener('input', updateOdoHint);
        updateOdoHint();
        if (countryEl) {
          countryEl.addEventListener('change', function () {
            state.prefs.stationCountry = normalizeCountryCode(countryEl.value);
            savePrefs();
            rebuildPick();
          });
        }
        function numOf(el) { return C.parseNum(el ? el.value : ''); }
        function fmtNum(n, dec) { var m = Math.pow(10, dec); return String(Math.round(n * m) / m); }
        // Like Fuelio: the two fields you type into stay put; the third follows.
        var calcOrder = existing ? ['pricePerUnit', 'amount'] : [];
        function syncCalc(source) {
          var res = C.fuelAutoFill(calcOrder, source, {
            volume: numOf(volEl), amount: numOf(amtEl), pricePerUnit: numOf(pplEl)
          });
          calcOrder = res.order;
          if (!res.field) return;
          var el = res.field === 'volume' ? volEl : res.field === 'amount' ? amtEl : pplEl;
          el.value = isFinite(res.value) ? fmtNum(res.value, res.field === 'amount' ? 2 : 3) : '';
        }
        volEl.addEventListener('input', function () { syncCalc('volume'); });
        amtEl.addEventListener('input', function () { syncCalc('amount'); });
        pplEl.addEventListener('input', function () { syncCalc('pricePerUnit'); });

        function stationName() {
          if (!pickEl) return String(stationEl.value || '').trim();
          return pickEl.value === STATION_OTHER ? String(stationEl.value || '').trim() : pickEl.value;
        }
        function updateStar() {
          starBtn.textContent = isFavoriteStation(stationName()) ? '\u2605' : '\u2606';
        }
        function rebuildPick() {
          if (!pickEl) return;
          var other = pickEl.value === STATION_OTHER;
          var cur = other ? '' : pickEl.value;
          pickEl.innerHTML = stationPickHtml(cur, v);
          if (other) pickEl.value = STATION_OTHER;
          stationEl.hidden = !other;
          if (!other) stationEl.value = cur;
          updateStar();
        }
        if (pickEl) {
          pickEl.addEventListener('change', function () {
            if (pickEl.value === STATION_OTHER) {
              stationEl.hidden = false;
              if (stationIsBrand(stationEl.value, v)) stationEl.value = '';
              try { stationEl.focus(); } catch (e) { /* ignore */ }
            } else {
              stationEl.value = pickEl.value;
              stationEl.hidden = true;
            }
            updateStar();
          });
        }
        stationEl.addEventListener('input', updateStar);
        starBtn.addEventListener('click', function () {
          var name = stationName();
          if (!name) { if (pickEl) pickEl.focus(); return; }
          var added = toggleFavoriteStation(name);
          haptic('light');
          rebuildPick();
          toast(added ? 'Saved to favorite stations' : 'Removed from favorite stations');
        });
        updateStar();
        form.__draftGetExtra = function () { return { calcOrder: calcOrder.slice() }; };
        form.__draftRestore = function () {
          var vals = form.__draftValues || {};
          var ex = form.__draftExtraState;
          if (ex && Object.prototype.toString.call(ex.calcOrder) === '[object Array]') calcOrder = ex.calcOrder.slice();
          updateOdoHint();
          if (pickEl) {
            var savedPick = vals.f_stationPick != null ? String(vals.f_stationPick) : pickEl.value;
            var other = savedPick === STATION_OTHER;
            var stationVal = String(stationEl.value || '').trim();
            pickEl.innerHTML = stationPickHtml(other ? '' : stationVal, v);
            if (other) pickEl.value = STATION_OTHER;
            stationEl.hidden = !other;
            updateStar();
          }
        };
      },
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var date = valOf(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setFieldErr(form, 'date', 'Pick a date.'); ok = false; }
        var odoRaw = valOf(form, 'odometer');
        var odoVal = C.parseNum(odoRaw);
        var odoModeVal = valOf(form, 'odoMode') === 'trip' ? 'trip' : 'total';
        var odo = 0;
        if (odoRaw === '' || isNaN(odoVal) || odoVal <= 0) {
          setFieldErr(form, 'odometer', odoModeVal === 'trip' ? 'Enter the trip distance.' : 'Enter the odometer reading.');
          ok = false;
        } else {
          odo = odoModeVal === 'trip' ? baseOdo + odoVal : odoVal;
          if (!(odo > 0)) { setFieldErr(form, 'odometer', 'Enter the odometer reading.'); ok = false; }
        }
        var vol = C.parseNum(valOf(form, 'volume'));
        if (isNaN(vol) || vol <= 0) { setFieldErr(form, 'volume', 'Enter the litres put in.'); ok = false; }
        var amtRaw = valOf(form, 'amount');
        var pplRaw = valOf(form, 'pricePerUnit');
        var amt = C.parseNum(amtRaw);
        var ppl = C.parseNum(pplRaw);
        if ((amtRaw === '' || isNaN(amt) || amt <= 0) && ppl > 0 && vol > 0) amt = ppl * vol;
        if (isNaN(amt) || amt <= 0) { setFieldErr(form, 'amount', 'Enter the total cost or the price per litre.'); ok = false; }
        if (isNaN(ppl) || ppl <= 0) ppl = (amt > 0 && vol > 0) ? amt / vol : NaN;
        if (!ok) { focusFirstError(form); return; }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'expense',
          vehicleId: v.id,
          date: date,
          category: 'Fuel',
          odometer: odo,
          volume: Math.round(vol * 1000) / 1000,
          amount: Math.round(amt * 100) / 100,
          pricePerUnit: isFinite(ppl) ? Math.round(ppl * 1000) / 1000 : 0,
          fullTank: !!(form.querySelector('[name="fullTank"]') && form.querySelector('[name="fullTank"]').checked),
          station: valOf(form, 'station'),
          fuelType: valOf(form, 'fuelType'),
          notes: valOf(form, 'notes')
        };
        if (!(rec.pricePerUnit > 0)) delete rec.pricePerUnit;
        if (!rec.fuelType) delete rec.fuelType;
        if (!rec.station) delete rec.station;
        if (!rec.notes) delete rec.notes;
        putRecord(rec);
        closeModal();
        render();
        haptic('success');
        toast(existing ? 'Fill-up updated' : 'Fill-up logged');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this fill-up?', 'Removing it updates fuel economy, totals and reports on every synced device.', 'Delete fill-up', function () {
          deleteRecord(existing);
          render();
          haptic('warn');
          toast('Fill-up deleted');
        });
      } : null
    });
  }

  function fuelioSummary(counts) {
    counts = counts || {};
    var parts = [];
    if (counts.vehicles) parts.push(plural(counts.vehicles, 'vehicle'));
    if (counts.fillups) parts.push(plural(counts.fillups, 'fill-up'));
    if (counts.favorites) parts.push(plural(counts.favorites, 'favorite station'));
    if (counts.skipped) parts.push(counts.skipped + ' skipped');
    return parts.length ? 'Imported ' + parts.join(' \u00b7 ') : 'Nothing new to import';
  }

  function applyFuelioCsv(text) {
    var res = C.importFuelioCsv(text, state.doc.records, state.deviceId);
    if (!res || !res.ok) { toast('That file is not a Fuelio export CSV.'); return; }
    if (!res.records.length && !(res.favorites && res.favorites.length)) {
      toast(res.counts && res.counts.skipped ? 'No Fuelio rows could be imported. Check dates and amounts.' : 'No Fuelio rows found in that file.');
      return;
    }
    if (res.records.length) state.doc.records = C.mergeRecords(state.doc.records, res.records);
    if (res.favorites && res.favorites.length) mergeFavoriteStations(res.favorites);
    if (!state.prefs.selectedVehicleId) {
      var vs = vehicleList();
      if (vs.length) { state.prefs.selectedVehicleId = vs[0].id; savePrefs(); }
    }
    persist();
    render();
    toast(fuelioSummary(res.counts));
  }

  // ---------- reminders view ----------

  function renderReminders(v) {
    var recs = state.doc.records;
    var t = today();
    var sorted = C.sortReminders(recs, v, t);
    var archived = C.ofType(recs, 'reminder', v.id).filter(function (r) { return r.active === false; });
    archived.sort(function (a, b) {
      return String(b.lastDoneAt || b.date || '').localeCompare(String(a.lastDoneAt || a.date || ''));
    });

    var head = '<div class="page-head"><div><h1>Reminders</h1><p class="page-sub">Tax, insurance, registration and service, by date, by odometer, or both. Mark one done and a repeating reminder rolls on to the next.</p></div>' +
      '<div class="page-actions">' + addButton('reminder', 'Add reminder') + '</div></div>';

    var activeHtml = sorted.length
      ? '<div class="rem-list">' + sorted.map(function (x) { return reminderCardHtml(x.reminder, x.status, v, true); }).join('') + '</div>'
      : emptyCard('bell', 'No reminders yet', 'Set one for the next oil change or your insurance renewal. Trigger it by date, by odometer reading, or both.', 'Add reminder', 'reminder');

    var archivedHtml = '';
    if (archived.length) {
      archivedHtml = '<details class="archived"><summary>Completed &amp; archived (' + archived.length + ')</summary><div class="rem-list">' +
        archived.map(function (r) {
          return reminderCardHtml(r, C.reminderStatus(r, v, C.latestOdometer(recs, v), t), v, false);
        }).join('') + '</div></details>';
    }

    var note = state.mode === 'server'
      ? '<p class="footnote mt-12">Date reminders raise a notification 7 days before and on the due day. Odometer reminders appear here as you log readings.</p>'
      : '';

    return head + activeHtml + archivedHtml + note;
  }

  // ---------- reports view ----------

  function renderReports(v) {
    var recs = state.doc.records;
    var t = today();
    var u = unitOf(v);
    var preset = state.period;
    var presets = [['month', 'This month'], ['quarter', '3 months'], ['year', 'This year'], ['all', 'All time']];
    var earliest = C.earliestEntryDate(recs, v.id);
    var b = C.periodBounds(preset, t, earliest);
    var inPeriod = C.entriesOfVehicle(recs, v.id).filter(function (r) { return r.date >= b.from && r.date <= b.to; });
    var T = C.totals(recs, v.id, b.from, b.to);
    var dist = C.distanceInPeriod(recs, v, b.from, b.to);

    function perDay(n) { return n / b.days; }
    function perDist(n) { return dist > 0 ? n / dist : null; }
    function perDistText(n) { var x = perDist(n); return x == null ? '—' : money(x); }

    var chips = '<div class="chips" role="group" aria-label="Report period">' + presets.map(function (p) {
      return '<button class="chip' + (preset === p[0] ? ' active' : '') + '" data-act="period" data-preset="' + p[0] + '" aria-pressed="' + (preset === p[0]) + '">' + p[1] + '</button>';
    }).join('') + '</div>';
    var note = '<span class="report-period-note">' + plural(inPeriod.length, 'entry', 'entries') + ' · ' + C.fmtDate(b.from) + ' – ' + C.fmtDate(b.to) + '</span>';

    function rcCard(cls, iconName, name, totalText, totalCls, feet) {
      return '<div class="rc">' +
        '<div class="rc-head"><span class="rc-dot ' + cls + '">' + icon(iconName) + '</span><span class="rc-name">' + name + '</span></div>' +
        '<div class="rc-total-label">Total</div>' +
        '<div class="rc-total ' + (totalCls || '') + '">' + totalText + '</div>' +
        '<div class="rc-foot">' + feet.map(function (f) {
          return '<div><div class="k">' + f[0] + '</div><div class="v">' + f[1] + '</div></div>';
        }).join('') + '</div>' +
      '</div>';
    }

    var cards = '<div class="report-cards">' +
      rcCard('petrol', 'dash', 'Balance', money(T.balance), T.balance < 0 ? 'brake' : '', [
        ['By day', money(perDay(T.balance))], ['By ' + u, perDistText(T.balance)]
      ]) +
      rcCard('slate', 'car', 'Distance', C.group(dist, 0) + ' ' + u, '', [
        ['Daily average', C.group(dist / b.days, 0) + ' ' + u]
      ]) +
      rcCard('brake', 'receipt', 'Cost', money(T.cost), 'brake', [
        ['By day', money(perDay(T.cost))], ['By ' + u, perDistText(T.cost)]
      ]) +
      rcCard('good', 'coins', 'Income', money(T.income), 'good', [
        ['By day', money(perDay(T.income))], ['By ' + u, perDistText(T.income)]
      ]) +
    '</div>';

    // month-by-month chart for the last 12 months
    var months = C.monthTotals(recs, v.id, 12, t);
    var maxVal = 1;
    months.forEach(function (m) {
      if (m.cost > maxVal) maxVal = m.cost;
      if (m.income > maxVal) maxVal = m.income;
    });
    function compact(n) {
      if (n >= 1000000) return (n / 1000000).toFixed(n >= 10000000 ? 0 : 1) + 'M';
      if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k';
      if (n >= 10 || Math.abs(n - Math.round(n)) < 0.005) return String(Math.round(n));
      return n.toFixed(n < 1 ? 2 : 1).replace(/0+$/, '').replace(/\.$/, '');
    }
    var grid = '';
    [1, 0.75, 0.5, 0.25, 0].forEach(function (f) {
      grid += '<div class="gl" style="top:' + ((1 - f) * 100).toFixed(1) + '%"><span>' + compact(maxVal * f) + '</span></div>';
    });
    var cols = months.map(function (m, i) {
      var costPct = m.cost > 0 ? Math.max(2.5, m.cost / maxVal * 100) : 0;
      var incPct = m.income > 0 ? Math.max(2.5, m.income / maxVal * 100) : 0;
      var costBar;
      if (m.cost > 0) {
        var segs = '';
        if (m.services > 0) segs += '<i class="seg-s" style="flex-grow:' + m.services + '"></i>';
        if (m.expenses > 0) segs += '<i class="seg-e" style="flex-grow:' + m.expenses + '"></i>';
        if (!segs) segs = '<i class="seg-s" style="flex-grow:1"></i>';
        costBar = '<div class="bar cost" style="height:' + costPct.toFixed(1) + '%">' + segs + '</div>';
      } else {
        costBar = '<div class="bar zero"></div>';
      }
      var incBar = m.income > 0 ? '<div class="bar income" style="height:' + incPct.toFixed(1) + '%"></div>' : '';
      var title = C.monthKeyLabel(m.key) + ' — cost ' + money(m.cost) + ', income ' + money(m.income);
      var showLabel = (i % 2 === 0) || i === months.length - 1;
      var label = m.key.slice(5) === '01' ? m.label + ' ' + String(m.year).slice(2) : m.label;
      return '<div class="col" title="' + esc(title) + '"><div class="col-bars">' + costBar + incBar + '</div>' +
        '<div class="col-label">' + (showLabel ? esc(label) : '') + '</div></div>';
    }).join('');

    var chart = '<div class="card chart-card">' +
      '<div class="chart-title-row"><span class="chart-title">Cost and income, month by month</span>' +
        '<span class="chart-legend">' +
          '<span><i class="lg-dot services"></i>Services</span>' +
          '<span><i class="lg-dot expenses"></i>Other costs</span>' +
          '<span><i class="lg-dot income"></i>Income</span>' +
        '</span></div>' +
      '<div class="chart"><div class="chart-grid">' + grid + '</div><div class="chart-cols">' + cols + '</div></div>' +
    '</div>';

    var bd = C.categoryBreakdown(recs, v.id, b.from, b.to);
    var bdMax = 0;
    bd.forEach(function (x) { if (x.amount > bdMax) bdMax = x.amount; });
    var bdHtml;
    if (bd.length) {
      bdHtml = '<div class="card breakdown">' +
        '<div class="chart-title-row"><span class="chart-title">Where the cost went</span>' +
          '<span class="report-period-note">' + C.fmtDate(b.from) + ' – ' + C.fmtDate(b.to) + '</span></div>' +
        bd.map(function (x, i) {
          var pct = bdMax > 0 ? Math.max(4, x.amount / bdMax * 100) : 0;
          return '<div class="bd-row"><span class="bd-name">' + esc(x.name) + '</span>' +
            '<span class="bd-track"><span class="bd-fill' + (i === 0 ? '' : ' alt') + '" style="display:block;width:' + pct.toFixed(1) + '%"></span></span>' +
            '<span class="bd-amt">' + money(x.amount) + '</span></div>';
        }).join('') + '</div>';
    } else {
      bdHtml = '<div class="card"><div class="card-pad"><p class="footnote">No costs in this period yet. Add a service or a cost and it shows up here.</p></div></div>';
    }

    var exportBar = '<div class="report-export">' +
      '<span class="report-export-label">Export report</span>' +
      '<button class="btn btn-ghost btn-sm" data-act="export-report" data-format="csv" aria-label="Export report as CSV">' + icon('download') + '<span>CSV</span></button>' +
      '<button class="btn btn-ghost btn-sm" data-act="export-report" data-format="pdf" aria-label="Export report as PDF">' + icon('download') + '<span>PDF</span></button>' +
    '</div>';

    return '<div class="page-head"><div><h1>Reports</h1><p class="page-sub">Cost, income and balance for the period, per day and per kilometre, with the month-by-month picture.</p></div></div>' +
      '<div class="report-top">' + chips + note + '</div>' +
      exportBar + cards + chart + bdHtml;
  }

  // ---------- garage view ----------

  function vehicleRowHtml(x, v, recs) {
    var cur = x.id === v.id;
    var odo = C.latestOdometer(recs, x);
    var sub = [vehicleLine(x), C.group(odo, 0) + ' ' + C.distanceUnit(x)].filter(Boolean).join(' · ');
    return '<div class="veh' + (cur ? ' current' : '') + '">' +
      '<div class="veh-mark">' + icon('car') + '</div>' +
      '<div class="veh-main">' +
        '<div class="veh-name"><span>' + esc(x.name) + '</span>' + (cur ? '<span class="pill good">In use</span>' : '') + '</div>' +
        '<div class="veh-sub">' + esc(sub) + '</div>' +
      '</div>' +
      '<div class="veh-actions">' +
        (!cur ? '<button class="btn btn-sm btn-ghost" data-act="select-vehicle" data-id="' + esc(x.id) + '">Use</button>' : '') +
        '<button class="icon-btn" data-act="edit" data-type="vehicle" data-id="' + esc(x.id) + '" aria-label="Edit vehicle">' + icon('pencil') + '</button>' +
        '<button class="icon-btn danger" data-act="delete-vehicle" data-id="' + esc(x.id) + '" aria-label="Delete vehicle">' + icon('trash') + '</button>' +
      '</div>' +
    '</div>';
  }

  function prefsCardHtml() {
    var cur = state.prefs.currency;
    var known = C.CURRENCIES.some(function (c) { return c.code === cur; });
    var opts = C.CURRENCIES.map(function (c) {
      return '<option value="' + esc(c.code) + '"' + (c.code === cur ? ' selected' : '') + '>' +
        esc(c.code + ' — ' + c.symbol + ' · ' + c.name) + '</option>';
    }).join('');
    if (!known && cur) {
      opts = '<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>' + opts;
    }
    var app = state.prefs.appearance;
    var modes = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']];
    var appBtns = modes.map(function (m) {
      return '<button type="button" class="' + (app === m[0] ? 'active' : '') + '" data-act="appearance" data-mode="' + m[0] + '" aria-pressed="' + (app === m[0]) + '">' + m[1] + '</button>';
    }).join('');
    return '<div class="card"><div class="card-pad">' +
      '<div class="panel-title">Display</div>' +
      '<div class="field mt-12"><span class="label">Appearance</span>' +
      '<div class="seg" role="group" aria-label="Appearance">' + appBtns + '</div>' +
      '<span class="hint">Light, dark, or follow this device.</span></div>' +
      '<div class="field mt-12"><label for="currencyInput">Currency</label>' +
      '<select id="currencyInput" aria-label="Currency" data-change="currency">' + opts + '</select>' +
      '<span class="hint">Used for every amount, on this device.</span></div>' +
    '</div></div>';
  }

  function backupCardHtml() {
    return '<div class="card"><div class="card-pad">' +
      '<div class="panel-title">Backup &amp; import</div>' +
      '<p class="panel-desc">A backup is one JSON file with every vehicle, service, cost, income and reminder. Importing merges it with what is already here.</p>' +
      '<p class="panel-desc">Coming from Drivvo? In its import sheet choose File → Download → CSV, then bring it in here: fill-ups become Fuel costs and services, costs and income keep their dates, odometers and amounts.</p>' +
      '<p class="panel-desc">Coming from Fuelio? Export its CSV (Vehicle + Log) and import it here: vehicles, fill-ups, stations and favorites carry over.</p>' +
      '<div class="btn-row mt-12">' +
        '<button class="btn btn-ghost" data-act="export">' + icon('download') + '<span>Export backup</span></button>' +
        '<button class="btn btn-ghost" data-act="import">' + icon('upload') + '<span>Import backup</span></button>' +
        '<button class="btn btn-ghost" data-act="import-drivvo">' + icon('upload') + '<span>Import from Drivvo</span></button>' +
        '<button class="btn btn-ghost" data-act="import-fuelio">' + icon('upload') + '<span>Import from Fuelio</span></button>' +
      '</div>' +
    '</div></div>';
  }

  // Pairing QR: the Mac shows a code the phone camera reads (web/qrcode.js,
  // MIT — see web/licenses/qrcode-generator-MIT.txt).
  function pairAddressRank(ip) {
    if (/^192\.168\./.test(ip)) return 3;
    if (/^10\./.test(ip)) return 2;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 1;
    return 0;
  }

  function pickPairAddress(addrs) {
    var best = '', rank = -1;
    for (var i = 0; i < addrs.length; i++) {
      var ip = String(addrs[i] || '');
      if (!ip || ip.indexOf('127.') === 0 || ip.indexOf('169.254.') === 0) continue;
      var r = pairAddressRank(ip);
      if (r > rank) { rank = r; best = ip; }
    }
    return best;
  }

  function pairUri(host, port, code) {
    return 'glovesky://pair?h=' + encodeURIComponent(host) + '&p=' + encodeURIComponent(String(port)) + '&c=' + encodeURIComponent(String(code));
  }

  // Drawn dark-on-light in both themes so the phone camera reads it the same way.
  function qrSvg(text) {
    if (typeof window.qrcode !== 'function') return '';
    var qr;
    try {
      qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
    } catch (e) { return ''; }
    var n = qr.getModuleCount();
    var pad = 2;
    var d = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d += 'M' + (c + pad) + ' ' + (r + pad) + 'h1v1h-1z';
      }
    }
    var size = n + pad * 2;
    return '<svg class="qr-svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" aria-hidden="true"><path d="' + d + '" fill="currentColor"/></svg>';
  }

  function syncCardHtml() {
    if (state.mode === 'server') {
      var m = state.meta || {};
      var port = m.port || 47800;
      var addrs = (m.addresses && m.addresses.length) ? m.addresses : [];
      var addrHtml = addrs.length
        ? addrs.map(function (ip) { return '<div class="addr">' + esc(ip + ':' + port) + '</div>'; }).join('')
        : '<div class="sync-note">Join this Mac to Wi-Fi to see its address.</div>';
      var qrHost = pickPairAddress(addrs);
      var qrMarkup = (qrHost && m.pairCode) ? qrSvg(pairUri(qrHost, port, m.pairCode)) : '';
      var qrBlock = qrMarkup
        ? '<div class="sync-qr"><div class="qr-tile">' + qrMarkup + '</div><span class="qr-cap">Scan with your phone</span></div>'
        : '';
      var devices = Array.isArray(m.devices) ? m.devices : [];
      var deviceRows = devices.map(function (d) {
        var when = d.lastSyncAt ? ('Last synced ' + timeAgo(d.lastSyncAt)) : 'Not synced yet';
        return '<div class="device-row">' +
          '<span class="device-main"><b>' + esc(d.name || 'Android phone') + '</b><span>Paired ' + esc(timeAgo(d.createdAt)) + ' \u00b7 ' + esc(when) + '</span></span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="forget-device" data-id="' + esc(d.id || '') + '">Forget</button>' +
        '</div>';
      }).join('');
      var devicesBlock = '<div class="sync-devices">' +
        '<div class="kv"><span class="k">Paired phones</span></div>' +
        (deviceRows
          ? '<div class="device-list">' + deviceRows + '</div>' +
            '<div class="sync-note">Each phone signs its sync with its own key. Forget a phone to cut it off; it will need to pair again.</div>'
          : '<div class="sync-note">None yet. Each phone gets its own key when paired and signs every sync with it.</div>') +
      '</div>';
      return '<div class="card"><div class="card-pad">' +
        '<div class="panel-title">Sync with Android</div>' +
        '<p class="panel-desc">Open Glovesky on your phone and tap Find my Mac, scan this code, or enter the address and pairing code below. Both devices need to be on the same Wi-Fi.</p>' +
        '<div class="sync-top">' +
          '<div class="sync-block">' +
            '<div class="kv"><span class="k">Address and port</span><div class="addr-list">' + addrHtml + '</div></div>' +
            '<div class="kv"><span class="k">Pairing code</span><div class="pair-code-row"><div class="pair-code"><span class="code">' + esc(m.pairCode || '------') + '</span></div>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="rotate-code">New code</button></div></div>' +
            '<div class="sync-note">This Mac keeps the main copy' + (m.dataPath ? ' in ' + esc(shortenPath(m.dataPath)) : '') + '. Services, costs, income and reminders merge both ways each time the phone syncs. A new code only affects new pairings; paired phones keep syncing.</div>' +
          '</div>' +
          qrBlock +
        '</div>' +
        devicesBlock +
      '</div></div>';
    }
    if (state.mode === 'android') {
      var s = state.doc.settings || {};
      var st = state.syncStatus || {
        kind: 'idle',
        text: s.syncHost
          ? (s.lastSyncAt ? ('Last synced ' + timeAgo(s.lastSyncAt)) : 'Not synced yet — changes are saved on this phone.')
          : 'Changes save on this phone. Add your Mac to sync.'
      };
      var stCls = st.kind === 'ok' ? 'ok' : st.kind === 'err' ? 'err' : '';
      var canPair = !!(window.AndroidBridge && typeof window.AndroidBridge.discoverAsync === 'function');
      var busy = !!pairing || discovering() || !!pairChoice;
      var actions = canPair
        ? '<div class="sync-actions">' +
            '<button type="button" class="btn btn-primary" data-act="discover"' + (busy ? ' disabled' : '') + '>' + icon('inspect') + '<span>Find my Mac</span></button>' +
            '<button type="button" class="btn btn-ghost" data-act="scan-qr"' + (busy ? ' disabled' : '') + '><span>Scan QR</span></button>' +
          '</div>'
        : '';
      return '<div class="card"><div class="card-pad">' +
        '<div class="panel-title">Sync with your Mac</div>' +
        '<p class="panel-desc">Keep Glovesky open on your Mac and join the same Wi-Fi, then find it here.</p>' +
        '<div class="sync-block">' +
          actions +
          (canPair ? '<div id="discoverBox">' + discoverBoxHtml() + '</div>' : '') +
          '<form id="syncForm" autocomplete="off" novalidate>' +
            '<details class="manual-pair"' + (canPair ? '' : ' open') + '>' +
              '<summary>Enter address manually</summary>' +
              '<div class="form-grid mt-12">' +
                '<div class="field"><label for="syncHost">Mac address</label><input id="syncHost" name="syncHost" aria-label="Mac address" inputmode="decimal" autocomplete="off" placeholder="192.168.1.20" value="' + esc(s.syncHost || '') + '"></div>' +
                '<div class="field"><label for="syncPort">Port</label><input id="syncPort" name="syncPort" aria-label="Port" inputmode="numeric" autocomplete="off" placeholder="47800" value="' + esc(String(s.syncPort || 47800)) + '"></div>' +
                '<div class="field span-2"><label for="syncCode">Pairing code</label><input id="syncCode" name="syncCode" aria-label="Pairing code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="6 digits from the Mac app" value="' + esc(s.syncCode || '') + '"></div>' +
              '</div>' +
              '<div class="btn-row mt-12"><button type="submit" class="btn btn-ghost">' + icon('sync') + '<span>Sync now</span></button></div>' +
            '</details>' +
            '<div class="sync-status ' + stCls + '" id="syncStatus">' + esc(st.text) + '</div>' +
            '<div class="sync-note">Changes save on this phone first and sync with your Mac when it is on the same Wi-Fi. Nothing goes to the internet.</div>' +
          '</form>' +
        '</div>' +
      '</div></div>';
    }
    return '<div class="card"><div class="card-pad">' +
      '<div class="panel-title">Sync</div>' +
      '<p class="panel-desc">Syncing with Android works inside the Mac and Android apps. In a plain browser, data stays in this browser\u2019s storage.</p>' +
    '</div></div>';
  }

  function renderGarage(v) {
    var recs = state.doc.records;
    var vehRows = vehicleList().map(function (x) { return vehicleRowHtml(x, v, recs); }).join('');
    var vehiclesCard = '<div class="card"><div class="card-head"><h2>Vehicles</h2></div><div class="mt-8">' + vehRows + '</div></div>';
    return '<div class="page-head"><div><h1>Garage</h1><p class="page-sub">Your vehicles, the sync link to your phone, and backups.</p></div>' +
      '<div class="page-actions">' + addButton('vehicle', 'Add vehicle') + '</div></div>' +
      '<div class="garage-grid">' +
        '<div class="garage-col">' + vehiclesCard + prefsCardHtml() + '</div>' +
        '<div class="garage-col">' + syncCardHtml() + backupCardHtml() + '</div>' +
      '</div>';
  }

  // ---------- modal helpers ----------

  var modalHandlers = { onSubmit: null, onDelete: null };
  var modalOpener = null;
  var lastClickTarget = null;

  function rememberFocus() {
    var a = document.activeElement;
    if (!a || a === document.body || !a.isConnected) a = lastClickTarget;
    if (a && a !== document.body && a.isConnected && typeof a.focus === 'function') modalOpener = a;
  }

  function restoreFocus() {
    var el = modalOpener;
    modalOpener = null;
    if (el && el.isConnected) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  // Keep keyboard focus inside the open dialog while Tab is pressed.
  function trapFocus(e) {
    var modal = document.querySelector('#modalRoot .modal');
    if (!modal) return;
    var nodes = Array.prototype.filter.call(
      modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.getClientRects().length > 0; }
    );
    if (!nodes.length) return;
    var first = nodes[0], last = nodes[nodes.length - 1];
    var active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !modal.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !modal.contains(active)) {
      e.preventDefault(); first.focus();
    }
  }

  function captureDraftValues(form) {
    var values = {};
    var els = form.querySelectorAll('input, select, textarea');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.disabled) continue;
      if (el.type === 'button' || el.type === 'submit' || el.type === 'file') continue;
      var key = el.name || el.id;
      if (!key) continue;
      values[key] = (el.type === 'checkbox' || el.type === 'radio') ? (el.checked ? 1 : 0) : el.value;
    }
    return values;
  }

  function saveModalDraft(form) {
    if (!modalDraft || !form) return;
    modalDraft.values = captureDraftValues(form);
    modalDraft.extra = (typeof form.__draftGetExtra === 'function') ? form.__draftGetExtra() : null;
    modalDraft.at = Date.now();
    uiState.draft = modalDraft;
    writeUiState();
  }

  function clearModalDraft() {
    if (!modalDraft && !uiState.draft) return;
    modalDraft = null;
    uiState.draft = null;
    writeUiState();
  }

  function draftOpener(kind, id) {
    if (kind === 'fillup') {
      if (id === 'new') { if (!currentVehicle()) return false; openFillUpModal(null); return true; }
      var fuel = findLive(id);
      if (!fuel || fuel.category !== 'Fuel') return false;
      openFillUpModal(fuel);
      return true;
    }
    var rec = id === 'new' ? null : findLive(id);
    if (id !== 'new' && !rec) return false;
    if (kind === 'vehicle') openVehicleModal(rec);
    else if (kind === 'service') openServiceModal(rec);
    else if (kind === 'expense') openExpenseModal(rec);
    else if (kind === 'income') openIncomeModal(rec);
    else if (kind === 'reminder') openReminderModal(rec);
    else return false;
    return true;
  }

  function restoreModalDraft() {
    var draft = uiState.draft;
    if (!draft || !draft.key || !draft.values) return;
    var parts = String(draft.key).split(':');
    var kind = parts[0], id = parts.slice(1).join(':') || 'new';
    skipModalFocus = true;
    var opened = false;
    try { opened = draftOpener(kind, id); } catch (e) { opened = false; }
    skipModalFocus = false;
    var form = $('modalForm');
    if (!opened || !form) { uiState.draft = null; writeUiState(); return; }
    var els = form.querySelectorAll('input, select, textarea');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.disabled || el.type === 'button' || el.type === 'submit' || el.type === 'file') continue;
      var key = el.name || el.id;
      if (!key || !Object.prototype.hasOwnProperty.call(draft.values, key)) continue;
      var val = draft.values[key];
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = !!val;
      else el.value = val == null ? '' : String(val);
    }
    form.__draftValues = draft.values;
    form.__draftExtraState = draft.extra || null;
    if (typeof form.__draftRestore === 'function') {
      try { form.__draftRestore(); } catch (e2) { /* ignore */ }
    }
    modalDraft = { key: draft.key, values: {}, at: Date.now(), lastField: draft.lastField || '', extra: draft.extra || null };
    saveModalDraft(form);
  }

  function resetModalState() {
    modalHandlers = { onSubmit: null, onDelete: null };
    modalDragging = null;
  }

  function clearModalDom() {
    if (modalCloseTimer) { clearTimeout(modalCloseTimer); modalCloseTimer = null; }
    var root = $('modalRoot');
    if (root) root.innerHTML = '';
  }

  function clearModal() {
    clearModalDom();
    resetModalState();
    clearModalDraft();
  }

  // Drag the sheet down from its header (or from the body when it is scrolled
  // to the top) to dismiss; short drags spring back.
  function wireSheetDismiss(form) {
    var wrap = form.parentNode;
    var suppressClick = 0;
    var drag = null;

    form.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 1) { drag = null; return; }
      var t = ev.touches[0];
      var body = form.querySelector('.modal-body');
      var inHead = t.clientY < form.getBoundingClientRect().top + 72;
      var atTop = body ? body.scrollTop <= 0 : true;
      if (!inHead && !atTop) { drag = null; return; }
      drag = { id: t.identifier, startY: t.clientY, startX: t.clientX, dy: 0, inHead: inHead, atTop: atTop, active: false, time: Date.now() };
    }, { passive: true });

    form.addEventListener('touchmove', function (ev) {
      if (!drag) return;
      var t = null;
      for (var i = 0; i < ev.touches.length; i++) if (ev.touches[i].identifier === drag.id) t = ev.touches[i];
      if (!t) return;
      var dy = t.clientY - drag.startY;
      var dx = t.clientX - drag.startX;
      if (!drag.active) {
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) { drag = null; return; }
        if (dy <= 4) {
          if (dy < -4) drag = null;
          return;
        }
        if (!drag.inHead && !drag.atTop) { drag = null; return; }
        drag.active = true;
        form.style.animation = 'none';
        form.style.transition = 'none';
      }
      if (ev.cancelable) ev.preventDefault();
      drag.dy = Math.max(0, dy);
      if (!drag.ticked && drag.dy > 96) {
        drag.ticked = true;
        haptic('light');
      }
      modalDragging = drag;
      form.style.transform = 'translateY(' + drag.dy + 'px)';
      if (wrap) wrap.style.opacity = String(Math.max(0.25, 1 - drag.dy / 480));
    }, { passive: false });

    function endDrag() {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (!d.active) return;
      suppressClick = Date.now() + 320;
      var speed = d.dy / Math.max(1, Date.now() - d.time);
      if (d.dy > 96 || (d.dy > 40 && speed > 0.8)) {
        closeModal();
        return;
      }
      modalDragging = null;
      form.style.transition = 'transform 200ms cubic-bezier(.22,.9,.3,1)';
      form.style.transform = '';
      if (wrap) {
        wrap.style.transition = 'opacity 200ms';
        wrap.style.opacity = '';
      }
      setTimeout(function () {
        if (!form.isConnected) return;
        form.style.transition = '';
        form.style.animation = '';
        if (wrap) wrap.style.transition = '';
      }, 220);
    }
    form.addEventListener('touchend', endDrag);
    form.addEventListener('touchcancel', endDrag);
    form.addEventListener('click', function (ev) {
      if (Date.now() < suppressClick) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);
  }

  function openModal(opts) {
    clearModal();
    rememberFocus();
    var root = $('modalRoot');
    var foot = opts.hideFoot ? '' : '<div class="modal-foot">' +
      (opts.deleteLabel ? '<button type="button" class="btn btn-danger btn-sm" data-act="modal-delete">' + esc(opts.deleteLabel) + '</button>' : '') +
      '<span class="spacer"></span>' +
      '<button type="button" class="btn btn-ghost" data-act="close-modal">Cancel</button>' +
      '<button type="submit" class="btn btn-primary">' + esc(opts.submitLabel || 'Save') + '</button>' +
    '</div>';
    root.innerHTML = '<div class="modal-backdrop" data-act="backdrop">' +
      '<form class="modal' + (opts.narrow ? ' narrow' : '') + '" id="modalForm" novalidate role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
        '<div class="modal-head"><h2>' + esc(opts.title) + '</h2><button type="button" class="icon-btn" data-act="close-modal" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-body">' + opts.body + '</div>' + foot +
      '</form>' +
    '</div>';
    updateBackHandled();
    modalHandlers = { onSubmit: opts.onSubmit || null, onDelete: opts.onDelete || null };
    var form = $('modalForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (modalHandlers.onSubmit) modalHandlers.onSubmit(form);
    });
    if (opts.onMount) opts.onMount(form);
    if (opts.draftKey) {
      modalDraft = { key: opts.draftKey, values: {}, at: Date.now(), lastField: '', extra: null };
      saveModalDraft(form);
      form.addEventListener('input', function (ev) {
        if (!modalDraft) return;
        modalDraft.lastField = (ev.target && (ev.target.name || ev.target.id)) || '';
        saveModalDraft(form);
      });
      form.addEventListener('change', function (ev) {
        if (!modalDraft) return;
        modalDraft.lastField = (ev.target && (ev.target.name || ev.target.id)) || '';
        saveModalDraft(form);
      });
    }
    wireSheetDismiss(form);
    if (!skipModalFocus) {
      var target = null;
      if (opts.focusSelector) target = form.querySelector(opts.focusSelector);
      if (!target) target = form.querySelector('input:not([type=hidden]):not([disabled]), select, textarea');
      if (target) {
        try {
          target.focus();
          if (target.tagName === 'INPUT' && target.type !== 'date' && target.value) target.select();
        } catch (e) { /* ignore */ }
      }
    }
  }

  function closeModal() {
    var root = $('modalRoot');
    var wrap = root ? root.querySelector('.modal-backdrop') : null;
    if (!wrap) { clearModal(); restoreFocus(); updateBackHandled(); return; }
    var byDrag = !!modalDragging;
    resetModalState();
    clearModalDraft();
    try {
      var active = document.activeElement;
      if (active && active.blur && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) active.blur();
    } catch (e) { /* ignore */ }
    if (reducedMotion()) {
      clearModalDom();
      restoreFocus();
      updateBackHandled();
      return;
    }
    var modal = wrap.querySelector('.modal');
    if (byDrag && modal) {
      modal.style.animation = 'none';
      modal.style.transition = 'transform 180ms cubic-bezier(.22,.9,.3,1)';
      modal.style.transform = 'translateY(100%)';
      wrap.style.transition = 'opacity 180ms ease-in';
      wrap.style.opacity = '0';
    } else {
      wrap.classList.add('closing');
    }
    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      if (modalCloseTimer) { clearTimeout(modalCloseTimer); modalCloseTimer = null; }
      var r = $('modalRoot');
      if (r && wrap.parentNode === r) r.removeChild(wrap);
      if (r && r.querySelector('.modal-backdrop')) return;
      if (r) r.innerHTML = '';
      restoreFocus();
      updateBackHandled();
    };
    modalCloseTimer = setTimeout(finish, 210);
  }

  function dismissConfirm(wrap, after) {
    var done = false;
    var finish = function () {
      if (done) return;
      done = true;
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      var r = $('modalRoot');
      if (r && !r.querySelector('.modal-backdrop')) r.innerHTML = '';
      restoreFocus();
      updateBackHandled();
      if (after) after();
    };
    if (reducedMotion()) { finish(); return; }
    wrap.classList.add('closing');
    setTimeout(finish, 190);
  }

  function openConfirm(title, message, confirmLabel, onConfirm) {
    rememberFocus();
    var root = $('modalRoot');
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = '<div class="modal narrow" role="alertdialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head"><h2>' + esc(title) + '</h2></div>' +
      '<div class="modal-body"><p class="modal-msg">' + esc(message) + '</p></div>' +
      '<div class="modal-foot"><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-confirm="cancel">Cancel</button>' +
        '<button type="button" class="btn btn-danger btn-solid" data-confirm="ok">' + esc(confirmLabel) + '</button>' +
      '</div>' +
    '</div>';
    root.appendChild(wrap);
    updateBackHandled();
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) { dismissConfirm(wrap, null); return; }
      var btn = e.target.closest('[data-confirm]');
      if (!btn) return;
      var ok = btn.getAttribute('data-confirm') === 'ok';
      dismissConfirm(wrap, ok ? onConfirm : null);
    });
    var ok = wrap.querySelector('[data-confirm="ok"]');
    if (ok) { try { ok.focus(); } catch (e2) { /* ignore */ } }
  }

  function fieldWrap(label, name, control, opts) {
    opts = opts || {};
    return '<div class="field' + (opts.span ? ' span-2' : '') + '" data-field="' + name + '">' +
      '<label for="f_' + name + '">' + esc(label) + '</label>' + control +
      (opts.warn ? '<span class="warnmsg"></span>' : '') +
      (opts.hint ? '<span class="hint">' + esc(opts.hint) + '</span>' : '') +
      '<span class="msg"></span>' +
    '</div>';
  }
  function textField(label, name, value, attrs, opts) {
    return fieldWrap(label, name, '<input id="f_' + name + '" name="' + name + '" aria-label="' + esc(label) + '" autocomplete="off" ' + (attrs || '') + ' value="' + esc(value == null ? '' : value) + '">', opts);
  }
  function dateField(label, name, value, opts) {
    return fieldWrap(label, name, '<input id="f_' + name + '" name="' + name + '" type="date" aria-label="' + esc(label) + '" value="' + esc(value || '') + '">', opts);
  }
  function selectField(label, name, options, value, opts) {
    var html = '<select id="f_' + name + '" name="' + name + '" aria-label="' + esc(label) + '">' + options.map(function (o) {
      var v = typeof o === 'string' ? o : o.value;
      var t = typeof o === 'string' ? o : o.label;
      return '<option value="' + esc(v) + '"' + (String(value) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('') + '</select>';
    return fieldWrap(label, name, html, opts);
  }
  function textareaField(label, name, value, placeholder) {
    return fieldWrap(label, name, '<textarea id="f_' + name + '" name="' + name + '" aria-label="' + esc(label) + '" placeholder="' + esc(placeholder || '') + '">' + esc(value || '') + '</textarea>', { span: true });
  }

  function valOf(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    return el ? String(el.value == null ? '' : el.value).trim() : '';
  }
  function setFieldErr(form, name, message) {
    var f = form.querySelector('[data-field="' + name + '"]');
    if (!f) return;
    f.classList.add('err');
    var m = f.querySelector('.msg');
    if (m) m.textContent = message;
  }
  function clearFieldErrs(form) {
    Array.prototype.forEach.call(form.querySelectorAll('.field.err'), function (f) { f.classList.remove('err'); });
    Array.prototype.forEach.call(form.querySelectorAll('.field.warn'), function (f) { f.classList.remove('warn'); });
  }
  function focusFirstError(form) {
    var el = form.querySelector('.field.err input, .field.err select, .field.err textarea');
    if (el) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  // ---------- add menu ----------

  function openAddMenu() {
    var items = [
      ['fuel', 'fuel', 'petrol', 'Fill-up', 'Litres, price and odometer for real fuel economy'],
      ['service', 'wrench', 'petrol', 'Service', 'Oil change, tires, brakes — with odometer and shop'],
      ['expense', 'receipt', 'copper', 'Cost', 'Insurance, registration, tolls, parking'],
      ['income', 'coins', 'good', 'Income', 'Earnings or reimbursements for this vehicle'],
      ['reminder', 'bell', 'slate', 'Reminder', 'Tax, insurance, registration or service'],
      ['vehicle', 'car', 'slate', 'Vehicle', 'Add a car, motorcycle or other vehicle']
    ];
    var body = '<div class="menu-list">' + items.map(function (it) {
      return '<button type="button" class="menu-item" data-act="add-pick" data-type="' + it[0] + '">' +
        '<span class="row-ic ' + it[2] + '">' + icon(it[1]) + '</span>' +
        '<span><span class="menu-t">' + it[3] + '</span><span class="menu-d">' + esc(it[4]) + '</span></span>' +
      '</button>';
    }).join('') + '</div>';
    openModal({ title: 'Add', body: body, narrow: true, hideFoot: true });
  }

  // ---------- vehicle form ----------

  function openVehicleModal(existing) {
    var v = existing || { name: '', make: '', model: '', year: '', plate: '', vehicleType: 'Car', distanceUnit: 'km', initialOdometer: '' };
    var body = '<div class="form-grid">' +
      textField('Name', 'name', v.name, 'type="text" placeholder="e.g. My car"', { span: true }) +
      textField('Make', 'make', v.make, 'type="text" placeholder="Toyota"') +
      textField('Model', 'model', v.model, 'type="text" placeholder="Corolla"') +
      textField('Year', 'year', v.year || '', 'type="text" inputmode="numeric" maxlength="4" placeholder="2019"') +
      textField('Plate', 'plate', v.plate, 'type="text" placeholder="ABC 1234"') +
      selectField('Vehicle type', 'vehicleType', C.VEHICLE_TYPES, v.vehicleType || 'Car') +
      selectField('Distance unit', 'distanceUnit', [{ value: 'km', label: 'Kilometres (km)' }, { value: 'mi', label: 'Miles (mi)' }], v.distanceUnit || 'km') +
      textField('Current odometer', 'initialOdometer', v.initialOdometer === '' || v.initialOdometer == null ? '' : v.initialOdometer, 'type="text" inputmode="decimal" placeholder="e.g. 52051"') +
    '</div>' +
    '<p class="footnote">Odometer reminders and the per-km reports start counting from this reading.</p>';

    openModal({
      title: existing ? 'Edit vehicle' : 'Add vehicle',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add vehicle',
      deleteLabel: existing ? 'Delete vehicle' : null,
      focusSelector: '#f_name',
      draftKey: 'vehicle:' + (existing ? existing.id : 'new'),
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var name = valOf(form, 'name');
        if (!name) { setFieldErr(form, 'name', 'Give this vehicle a name.'); ok = false; }
        var odoRaw = valOf(form, 'initialOdometer');
        var odo = odoRaw === '' ? 0 : C.parseNum(odoRaw);
        if (isNaN(odo) || odo < 0) { setFieldErr(form, 'initialOdometer', 'Enter the odometer as a number (0 or more).'); ok = false; }
        var yearRaw = valOf(form, 'year');
        if (yearRaw && !/^\d{4}$/.test(yearRaw)) { setFieldErr(form, 'year', 'Use a four-digit year.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var wasEmpty = vehicleList().length === 0;
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'vehicle',
          name: name,
          make: valOf(form, 'make'),
          model: valOf(form, 'model'),
          year: yearRaw ? parseInt(yearRaw, 10) : null,
          plate: valOf(form, 'plate'),
          vehicleType: valOf(form, 'vehicleType') || 'Car',
          distanceUnit: valOf(form, 'distanceUnit') === 'mi' ? 'mi' : 'km',
          initialOdometer: odo
        };
        putRecord(rec);
        if (wasEmpty || !currentVehicle()) {
          state.prefs.selectedVehicleId = rec.id;
          savePrefs();
        }
        if (wasEmpty) state.view = 'dash';
        closeModal();
        render();
        haptic('success');
        toast(existing ? 'Vehicle updated' : (wasEmpty ? 'Vehicle added' : 'Vehicle added'));
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete ' + (existing.name || 'this vehicle') + '?',
          'Its services, costs, income and reminders are deleted with it, and the deletion syncs to your other devices.',
          'Delete vehicle', function () {
            deleteVehicleCascade(existing);
            render();
            haptic('warn');
            toast('Vehicle deleted');
          });
      } : null
    });
  }

  // ---------- service form ----------

  function itemRowHtml(it) {
    return '<div class="item-row">' +
      '<input class="item-name" list="serviceTypeList" autocomplete="off" placeholder="Oil change" aria-label="Service type" value="' + esc(it && it.name ? it.name : '') + '">' +
      '<input class="item-cost" inputmode="decimal" autocomplete="off" placeholder="Cost" aria-label="Cost" value="' + esc(it && it.cost != null && it.cost !== '' ? String(it.cost) : '') + '">' +
      '<button type="button" class="icon-btn rm" data-act="remove-item" aria-label="Remove item">' + icon('x') + '</button>' +
    '</div>';
  }

  function openServiceModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var latest = C.latestOdometer(state.doc.records, v);
    var s = existing || { date: today(), odometer: '', place: '', title: '', notes: '', discount: '' };
    var items = existing && Array.isArray(existing.items) && existing.items.length
      ? existing.items
      : (existing ? [{ name: existing.serviceType || '', cost: existing.cost != null ? existing.cost : '' }] : [{ name: '', cost: '' }]);

    var body = '<div class="form-grid">' +
        dateField('Date', 'date', s.date || today()) +
        fieldWrap('Odometer (' + u + ')', 'odometer', '<input id="f_odometer" name="odometer" aria-label="Odometer (' + esc(u) + ')" inputmode="decimal" autocomplete="off" placeholder="e.g. ' + esc(C.group(latest || 52000, 0)) + '" value="' + esc(s.odometer === '' || s.odometer == null ? '' : s.odometer) + '">', { warn: true }) +
        textField('Place', 'place', s.place, 'type="text" placeholder="Auto repair shop"', { span: true }) +
        textField('Title (optional)', 'title', s.title, 'type="text" placeholder="e.g. 60k km service"', { span: true }) +
      '</div>' +
      '<div class="field" data-field="items"><span class="label">What was done</span>' +
        '<div class="item-rows" id="itemRows">' + items.map(itemRowHtml).join('') + '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm add-item" data-act="add-item">' + icon('plus') + '<span>Add another item</span></button>' +
        '<span class="msg"></span>' +
      '</div>' +
      '<div class="field" data-field="discount">' +
        '<label for="f_discount">Discount (optional)</label>' +
        '<input id="f_discount" name="discount" aria-label="Discount (optional)" class="input-medium" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(s.discount ? String(s.discount) : '') + '">' +
        '<span class="msg"></span>' +
      '</div>' +
      textareaField('Notes (optional)', 'notes', s.notes, 'Receipt number, what they found, what comes next…') +
      '<div class="total-line"><span>Total cost</span><b id="serviceTotal">' + money(0) + '</b></div>';

    openModal({
      title: existing ? 'Edit service' : 'Add service',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add service',
      deleteLabel: existing ? 'Delete service' : null,
      focusSelector: '#f_place',
      draftKey: 'service:' + (existing ? existing.id : 'new'),
      onMount: function (form) {
        var recalc = function () {
          var sum = 0;
          Array.prototype.forEach.call(form.querySelectorAll('.item-cost'), function (inp) {
            var n = C.parseNum(inp.value);
            if (!isNaN(n) && n > 0) sum += n;
          });
          var d = C.parseNum(valOf(form, 'discount'));
          if (isNaN(d) || d < 0) d = 0;
          var el = form.querySelector('#serviceTotal');
          if (el) el.textContent = money(Math.max(0, sum - d));
        };
        form.addEventListener('input', recalc);
        recalc();
        if (!existing && latest > 0) {
          var odo = form.querySelector('#f_odometer');
          if (odo) {
            odo.addEventListener('input', function () {
              var fld = odo.closest('.field');
              var warn = fld ? fld.querySelector('.warnmsg') : null;
              var n = C.parseNum(odo.value);
              if (fld && !isNaN(n) && n > 0 && n < latest) {
                fld.classList.add('warn');
                if (warn) warn.textContent = 'Lower than your last reading (' + C.group(latest, 0) + ' ' + u + ').';
              } else if (fld) {
                fld.classList.remove('warn');
              }
            });
          }
        }
        form.__draftGetExtra = function () {
          return {
            items: Array.prototype.map.call(form.querySelectorAll('.item-row'), function (row) {
              return {
                name: row.querySelector('.item-name') ? row.querySelector('.item-name').value : '',
                cost: row.querySelector('.item-cost') ? row.querySelector('.item-cost').value : ''
              };
            })
          };
        };
        form.__draftRestore = function () {
          var ex = form.__draftExtraState;
          var rows = form.querySelector('#itemRows');
          if (rows && ex && ex.items && ex.items.length) rows.innerHTML = ex.items.map(itemRowHtml).join('');
          recalc();
        };
      },
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var date = valOf(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setFieldErr(form, 'date', 'Pick a date.'); ok = false; }
        var odo = C.parseNum(valOf(form, 'odometer'));
        if (isNaN(odo) || odo < 0) { setFieldErr(form, 'odometer', 'Enter the odometer as a number.'); ok = false; }
        var itemsField = form.querySelector('[data-field="items"]');
        var items = [];
        var itemsOk = true;
        Array.prototype.forEach.call(form.querySelectorAll('.item-row'), function (row) {
          var nm = String(row.querySelector('.item-name').value || '').trim();
          var costRaw = String(row.querySelector('.item-cost').value || '').trim();
          var cost = costRaw === '' ? 0 : C.parseNum(costRaw);
          if (!nm || isNaN(cost) || cost < 0) { itemsOk = false; return; }
          items.push({ name: nm, cost: cost });
        });
        if (itemsField) {
          itemsField.classList.remove('err');
          var msg = itemsField.querySelector('.msg');
          if (msg) msg.textContent = '';
          if (!items.length || !itemsOk) {
            itemsField.classList.add('err');
            if (msg) msg.textContent = 'Each item needs a type and a cost (0 is fine).';
            ok = false;
          }
        }
        var discRaw = valOf(form, 'discount');
        var disc = discRaw === '' ? 0 : C.parseNum(discRaw);
        if (isNaN(disc) || disc < 0) { setFieldErr(form, 'discount', 'Enter the discount as a number, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'service',
          vehicleId: v.id,
          date: date,
          odometer: odo,
          place: valOf(form, 'place'),
          title: valOf(form, 'title'),
          items: items,
          discount: disc > 0 ? disc : 0,
          notes: valOf(form, 'notes')
        };
        putRecord(rec);
        closeModal();
        render();
        haptic('success');
        toast(existing ? 'Service updated' : 'Service logged');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this service?', 'Removing it updates totals and reports on every synced device.', 'Delete service', function () {
          deleteRecord(existing);
          render();
          haptic('warn');
          toast('Service deleted');
        });
      } : null
    });
  }

  // ---------- cost form ----------

  function openExpenseModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var latest = C.latestOdometer(state.doc.records, v);
    var e = existing || { date: today(), category: 'Insurance', amount: '', odometer: '', notes: '' };
    var body = '<div class="form-grid">' +
      dateField('Date', 'date', e.date || today()) +
      selectField('Category', 'category', C.EXPENSE_CATEGORIES, e.category || 'Other') +
      textField('Amount (' + currencySymbol() + ')', 'amount', e.amount === '' || e.amount == null ? '' : e.amount, 'type="text" inputmode="decimal" placeholder="0.00"') +
      textField('Odometer (optional)', 'odometer', e.odometer === '' || e.odometer == null ? '' : e.odometer, 'type="text" inputmode="decimal" placeholder="e.g. ' + esc(C.group(latest || 52000, 0)) + '"', { hint: u + ' — helps reports track distance.' }) +
    '</div>' +
    textareaField('Notes (optional)', 'notes', e.notes, 'Policy number, receipt, reason…');

    openModal({
      title: existing ? 'Edit cost' : 'Add cost',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add cost',
      deleteLabel: existing ? 'Delete cost' : null,
      draftKey: 'expense:' + (existing ? existing.id : 'new'),
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var date = valOf(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setFieldErr(form, 'date', 'Pick a date.'); ok = false; }
        var amount = C.parseNum(valOf(form, 'amount'));
        if (isNaN(amount) || amount <= 0) { setFieldErr(form, 'amount', 'Enter an amount greater than 0.'); ok = false; }
        var odoRaw = valOf(form, 'odometer');
        var odo = odoRaw === '' ? null : C.parseNum(odoRaw);
        if (odoRaw !== '' && (isNaN(odo) || odo < 0)) { setFieldErr(form, 'odometer', 'Enter the odometer as a number, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'expense',
          vehicleId: v.id,
          date: date,
          category: valOf(form, 'category') || 'Other',
          amount: amount,
          notes: valOf(form, 'notes')
        };
        if (odo != null) rec.odometer = odo;
        putRecord(rec);
        closeModal();
        render();
        haptic('success');
        toast(existing ? 'Cost updated' : 'Cost added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this cost?', 'Removing it updates totals and reports on every synced device.', 'Delete cost', function () {
          deleteRecord(existing);
          render();
          haptic('warn');
          toast('Cost deleted');
        });
      } : null
    });
  }

  // ---------- income form ----------

  function openIncomeModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var latest = C.latestOdometer(state.doc.records, v);
    var e = existing || { date: today(), source: 'Rideshare', amount: '', odometer: '', notes: '' };
    var body = '<div class="form-grid">' +
      dateField('Date', 'date', e.date || today()) +
      selectField('Source', 'source', C.INCOME_SOURCES, e.source || 'Other') +
      textField('Amount (' + currencySymbol() + ')', 'amount', e.amount === '' || e.amount == null ? '' : e.amount, 'type="text" inputmode="decimal" placeholder="0.00"') +
      textField('Odometer (optional)', 'odometer', e.odometer === '' || e.odometer == null ? '' : e.odometer, 'type="text" inputmode="decimal" placeholder="e.g. ' + esc(C.group(latest || 52000, 0)) + '"', { hint: u + ' — helps reports track distance.' }) +
    '</div>' +
    textareaField('Notes (optional)', 'notes', e.notes, 'Platform, trip or reference…');

    openModal({
      title: existing ? 'Edit income' : 'Add income',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add income',
      deleteLabel: existing ? 'Delete income' : null,
      draftKey: 'income:' + (existing ? existing.id : 'new'),
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var date = valOf(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setFieldErr(form, 'date', 'Pick a date.'); ok = false; }
        var amount = C.parseNum(valOf(form, 'amount'));
        if (isNaN(amount) || amount <= 0) { setFieldErr(form, 'amount', 'Enter an amount greater than 0.'); ok = false; }
        var odoRaw = valOf(form, 'odometer');
        var odo = odoRaw === '' ? null : C.parseNum(odoRaw);
        if (odoRaw !== '' && (isNaN(odo) || odo < 0)) { setFieldErr(form, 'odometer', 'Enter the odometer as a number, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'income',
          vehicleId: v.id,
          date: date,
          source: valOf(form, 'source') || 'Other',
          amount: amount,
          notes: valOf(form, 'notes')
        };
        if (odo != null) rec.odometer = odo;
        putRecord(rec);
        closeModal();
        render();
        haptic('success');
        toast(existing ? 'Income updated' : 'Income added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this income entry?', 'Removing it updates totals and reports on every synced device.', 'Delete income', function () {
          deleteRecord(existing);
          render();
          haptic('warn');
          toast('Income deleted');
        });
      } : null
    });
  }

  // ---------- reminder form ----------

  function openReminderModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var r = existing || { title: '', kind: 'Service', dueDate: '', dueOdometer: '', repeatMonths: '', repeatKm: '', notes: '', active: true };
    var restoring = !!(existing && existing.active === false);
    var body = '<div class="form-grid">' +
      textField('Title', 'title', r.title, 'type="text" placeholder="e.g. Oil change or Insurance renewal"', { span: true }) +
      selectField('Kind', 'kind', C.REMINDER_KINDS, r.kind || 'Service') +
      dateField('Due date', 'dueDate', r.dueDate || '') +
      textField('Due odometer (' + u + ')', 'dueOdometer', r.dueOdometer === '' || r.dueOdometer == null ? '' : r.dueOdometer, 'type="text" inputmode="decimal" placeholder="e.g. 60000"') +
      textField('Repeat every N months', 'repeatMonths', r.repeatMonths === '' || r.repeatMonths == null ? '' : r.repeatMonths, 'type="text" inputmode="numeric" placeholder="e.g. 6"') +
      textField('Repeat every N ' + u, 'repeatKm', r.repeatKm === '' || r.repeatKm == null ? '' : r.repeatKm, 'type="text" inputmode="decimal" placeholder="e.g. 5000"') +
      (restoring ? '<label class="checkbox span-2"><input type="checkbox" name="active"> Restore this reminder as active</label>' : '') +
    '</div>' +
    textareaField('Notes (optional)', 'notes', r.notes, 'Part number, shop, who to call…') +
    '<p class="footnote">Set a due date, an odometer reading, or both. With a repeat set, marking it done rolls it on to the next one.</p>';

    openModal({
      title: existing ? 'Edit reminder' : 'Add reminder',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add reminder',
      deleteLabel: existing ? 'Delete reminder' : null,
      focusSelector: '#f_title',
      draftKey: 'reminder:' + (existing ? existing.id : 'new'),
      onMount: function (form) {
        if (!existing || !r.title) {
          var kind = form.querySelector('#f_kind');
          var title = form.querySelector('#f_title');
          if (kind && title) {
            kind.addEventListener('change', function () {
              if (!title.value.trim() || C.REMINDER_KINDS.indexOf(title.value.trim()) >= 0) title.value = kind.value;
            });
          }
        }
      },
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var title = valOf(form, 'title');
        if (!title) { setFieldErr(form, 'title', 'Give the reminder a title.'); ok = false; }
        var dueDate = valOf(form, 'dueDate');
        if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) { setFieldErr(form, 'dueDate', 'Pick a valid date.'); ok = false; }
        var dueOdoRaw = valOf(form, 'dueOdometer');
        var dueOdo = dueOdoRaw === '' ? null : C.parseNum(dueOdoRaw);
        if (dueOdoRaw !== '' && (isNaN(dueOdo) || dueOdo < 0)) { setFieldErr(form, 'dueOdometer', 'Enter the odometer as a number, or leave it empty.'); ok = false; }
        if (!dueDate && dueOdo == null) { setFieldErr(form, 'dueDate', 'Set a due date or a due odometer (or both).'); ok = false; }
        var rmRaw = valOf(form, 'repeatMonths');
        var rm = rmRaw === '' ? 0 : C.parseNum(rmRaw);
        if (rmRaw !== '' && (isNaN(rm) || rm < 0 || Math.floor(rm) !== rm)) { setFieldErr(form, 'repeatMonths', 'Enter a whole number of months, or leave it empty.'); ok = false; }
        var rkRaw = valOf(form, 'repeatKm');
        var rk = rkRaw === '' ? 0 : C.parseNum(rkRaw);
        if (rkRaw !== '' && (isNaN(rk) || rk < 0)) { setFieldErr(form, 'repeatKm', 'Enter a distance, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var active = true;
        if (restoring) {
          var cb = form.querySelector('[name="active"]');
          active = !!(cb && cb.checked);
        }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'reminder',
          vehicleId: v.id,
          title: title,
          kind: valOf(form, 'kind') || 'Other',
          dueDate: dueDate || null,
          dueOdometer: dueOdo == null ? null : dueOdo,
          repeatMonths: rm > 0 ? rm : 0,
          repeatKm: rk > 0 ? rk : 0,
          notes: valOf(form, 'notes'),
          active: active
        };
        if (existing && existing.lastDoneAt) rec.lastDoneAt = existing.lastDoneAt;
        putRecord(rec);
        closeModal();
        render();
        haptic('success');
        toast(existing ? 'Reminder updated' : 'Reminder added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this reminder?', 'It is removed on every synced device.', 'Delete reminder', function () {
          deleteRecord(existing);
          render();
          haptic('warn');
          toast('Reminder deleted');
        });
      } : null
    });
  }

  // ---------- dispatchers ----------

  function openAdd(type) {
    if (type === 'vehicle') openVehicleModal(null);
    else if (type === 'service') openServiceModal(null);
    else if (type === 'fuel') openFillUpModal(null);
    else if (type === 'expense') openExpenseModal(null);
    else if (type === 'income') openIncomeModal(null);
    else if (type === 'reminder') openReminderModal(null);
  }
  function openEdit(rec) {
    if (!rec) return;
    if (rec.type === 'vehicle') openVehicleModal(rec);
    else if (rec.type === 'service') openServiceModal(rec);
    else if (rec.type === 'fuel') openFillUpModal(rec);
    else if (rec.type === 'expense') openExpenseModal(rec);
    else if (rec.type === 'income') openIncomeModal(rec);
    else if (rec.type === 'reminder') openReminderModal(rec);
  }
  function requestDeleteVehicle(rec) {
    openConfirm('Delete ' + (rec.name || 'this vehicle') + '?',
      'Its services, costs, income and reminders are deleted with it, and the deletion syncs to your other devices.',
      'Delete vehicle', function () {
        deleteVehicleCascade(rec);
        render();
        toast('Vehicle deleted');
      });
  }

  function markReminderDone(id) {
    var rec = findLive(id);
    if (!rec || rec.type !== 'reminder') return;
    var v = currentVehicle();
    if (!v) return;
    var prev = {};
    Object.keys(rec).forEach(function (k) { prev[k] = rec[k]; });
    var cur = C.latestOdometer(state.doc.records, v);
    var upd = C.completedFields(rec, today(), cur);
    var next = {};
    Object.keys(rec).forEach(function (k) { next[k] = rec[k]; });
    Object.keys(upd).forEach(function (k) { next[k] = upd[k]; });
    putRecord(next);
    render();
    var undone = false;
    function undo() {
      if (undone) return;
      undone = true;
      var back = {};
      Object.keys(prev).forEach(function (k) { back[k] = prev[k]; });
      putRecord(back);
      render();
      toast('Reminder restored');
    }
    var msg;
    if (upd.active === false) {
      msg = 'Reminder archived';
    } else {
      var parts = [];
      if (upd.dueDate) parts.push(C.fmtDate(upd.dueDate));
      if (upd.dueOdometer) parts.push('at ' + C.group(upd.dueOdometer, 0) + ' ' + C.distanceUnit(v));
      msg = parts.length ? 'Done — next due ' + parts.join(' ') : 'Reminder updated';
    }
    toast(msg, { actionLabel: 'Undo', onAction: undo });
  }

  // ---------- backup ----------

  function exportBackup() {
    var doc = { app: 'Glovesky', schema: 1, exportedAt: new Date().toISOString(), records: state.doc.records };
    var json = JSON.stringify(doc, null, 2);
    var filename = 'glovesky-backup-' + today() + '.json';
    if (state.mode === 'android' && window.AndroidBridge && typeof window.AndroidBridge.exportBackup === 'function') {
      try {
        window.AndroidBridge.exportBackup(filename, json);
      } catch (e) { toast('Could not save the backup.'); }
      return;
    }
    if (state.mode === 'android' && window.AndroidBridge && window.AndroidBridge.saveBackup) {
      try {
        var p = window.AndroidBridge.saveBackup(filename, json);
        toast('Backup saved to ' + p);
      } catch (e) { toast('Could not save the backup.'); }
      return;
    }
    if (window.ipc && typeof window.ipc.postMessage === 'function') {
      window.ipc.postMessage(JSON.stringify({ action: 'export', filename: filename, json: json }));
      toast('Choose where to save the backup');
      return;
    }
    if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native) {
      window.webkit.messageHandlers.native.postMessage({ action: 'export', filename: filename, json: json });
      toast('Choose where to save the backup');
      return;
    }
    try {
      var blob = new Blob([json], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 500);
    } catch (e2) { toast('Could not export the backup.'); }
  }

  function reportFileName(v, b, ext) {
    var slug = String(v.name || 'vehicle').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'vehicle';
    return 'glovesky-report-' + slug + '-' + b.from + '-to-' + b.to + '.' + ext;
  }

  function saveTextFile(filename, mime, text, kind) {
    if (state.mode === 'android' && window.AndroidBridge && typeof window.AndroidBridge.exportFile === 'function') {
      try {
        window.AndroidBridge.exportFile(filename, mime, text, kind || 'file');
      } catch (e) { return false; }
      return true;
    }
    if (window.ipc && typeof window.ipc.postMessage === 'function') {
      window.ipc.postMessage(JSON.stringify({ action: 'export', filename: filename, json: text }));
      toast('Choose where to save ' + (kind === 'report' ? 'the report' : 'the file'));
      return true;
    }
    if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native) {
      window.webkit.messageHandlers.native.postMessage({ action: 'export', filename: filename, json: text });
      toast('Choose where to save ' + (kind === 'report' ? 'the report' : 'the file'));
      return true;
    }
    try {
      var blob = new Blob([text], { type: mime || 'text/plain' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 500);
      return true;
    } catch (e2) { return false; }
  }

  function exportReport(format) {
    var v = currentVehicle();
    if (!v) return;
    var earliest = C.earliestEntryDate(state.doc.records, v.id);
    var b = C.periodBounds(state.period, today(), earliest);
    var code = state.prefs.currency || C.DEFAULT_CURRENCY;
    var isPdf = format === 'pdf';
    var filename = reportFileName(v, b, isPdf ? 'pdf' : 'csv');
    var content;
    try {
      content = isPdf
        ? C.reportPdf(state.doc.records, v, b.from, b.to, code)
        : C.reportCsv(state.doc.records, v, b.from, b.to, code);
    } catch (e) { toast('Could not build the report.'); return; }
    haptic('light');
    if (!saveTextFile(filename, isPdf ? 'application/pdf' : 'text/csv', content, 'report')) {
      toast('Could not export the report.');
    }
  }

  // ---------- drivvo csv import ----------

  function drivvoSummary(counts) {
    counts = counts || {};
    var parts = [];
    if (counts.vehicles) parts.push(plural(counts.vehicles, 'vehicle'));
    if (counts.refuelling) parts.push(plural(counts.refuelling, 'fill-up'));
    if (counts.services) parts.push(plural(counts.services, 'service'));
    if (counts.expenses) parts.push(plural(counts.expenses, 'cost'));
    if (counts.income) parts.push(plural(counts.income, 'income entry', 'income entries'));
    if (counts.skipped) parts.push(counts.skipped + ' skipped');
    return parts.length ? 'Imported ' + parts.join(' · ') : 'Nothing new to import';
  }

  function applyDrivvoCsv(text) {
    var res = C.importDrivvoCsv(text, state.doc.records, state.deviceId);
    if (!res || !res.ok) { toast('That file is not a Drivvo import CSV.'); return; }
    if (!res.records.length) {
      toast(res.counts && res.counts.skipped ? 'No Drivvo rows could be imported — check dates and amounts.' : 'No Drivvo rows found in that file.');
      return;
    }
    state.doc.records = C.mergeRecords(state.doc.records, res.records);
    if (!state.prefs.selectedVehicleId) {
      var vs = vehicleList();
      if (vs.length) { state.prefs.selectedVehicleId = vs[0].id; savePrefs(); }
    }
    persist();
    render();
    toast(drivvoSummary(res.counts));
  }

  function applyBackupText(text) {
    var parsed = null;
    try { parsed = JSON.parse(String(text)); } catch (err) { parsed = null; }
    var incoming = null;
    if (Array.isArray(parsed)) incoming = parsed;
    else if (parsed && Array.isArray(parsed.records)) incoming = parsed.records;
    if (!incoming) { toast('That file is not a Glovesky backup.'); return; }
    var clean = incoming.filter(function (r) { return r && typeof r === 'object' && typeof r.id === 'string' && r.id; });
    if (!clean.length) { toast('No records found in that backup.'); return; }
    state.doc.records = C.mergeRecords(state.doc.records, clean);
    persist();
    render();
    toast('Imported ' + plural(clean.length, 'record'));
  }

  function applyImportText(text, mode) {
    text = String(text == null ? '' : text);
    var trimmed = text.replace(/^\uFEFF/, '').trim();
    var looksJson = trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[';
    if (looksJson) { applyBackupText(text); return; }
    var looksFuelio = /(^|\r?\n)\s*"?##\s*Log\b/i.test(text);
    if (mode === 'fuelio' || looksFuelio) { applyFuelioCsv(text); return; }
    if (mode === 'drivvo' || !looksJson) { applyDrivvoCsv(text); return; }
    applyBackupText(text);
  }

  // The Mac shell hands files back after its native open panel.
  window.__gloveskyImport = applyImportText;

  function pickImport(mode) {
    importMode = mode;
    if (window.ipc && typeof window.ipc.postMessage === 'function') {
      window.ipc.postMessage(JSON.stringify({ action: 'import', mode: mode }));
      return;
    }
    var fi = $('importFile');
    if (fi) fi.click();
  }

  // ---------- android sync ----------

  function syncErrorText(code) {
    switch (String(code || '')) {
      case 'wrong_pair_code': return 'Pairing code does not match. Check the code in the Mac app (Garage).';
      case 'unknown_device': return 'This phone was forgotten on your Mac. Pair again to resume syncing.';
      case 'clock_skew': return 'Your phone\u2019s clock is off. Set the time to automatic and try again.';
      case 'unauthorized': case 'bad_signature': case 'replayed': return 'Could not verify sync with your Mac. Pair with it again.';
      case 'rate_limited': return 'Too many tries. Wait a minute and try again.';
      case 'timeout': return 'The Mac did not answer. Is it awake and on the same Wi-Fi?';
      case 'connect': case 'no_route': return 'Could not reach the Mac. Check the address and Wi-Fi.';
      case 'bad_response': return 'Unexpected reply from the Mac. Is the Mac app running?';
      default: return 'Sync failed. Check the address, port and Wi-Fi.';
    }
  }

  function setSyncStatus(text, kind) {
    state.syncStatus = { kind: kind || 'idle', text: text };
    updateSyncStatusDom();
  }

  function updateSyncStatusDom() {
    updateSyncIndicator();
    var el = document.getElementById('syncStatus');
    if (!el || !state.syncStatus) return;
    el.textContent = state.syncStatus.text;
    el.className = 'sync-status ' + (state.syncStatus.kind === 'ok' ? 'ok' : state.syncStatus.kind === 'err' ? 'err' : '');
  }

  // Quiet sync state for the phone's top bar: a small dot (tap to try again)
  // that says whether edits are saved here and already on the Mac.
  function syncIndicatorState() {
    if (!androidPaired()) return null;
    if (syncInFlight) return { kind: 'busy', label: 'Syncing with your Mac\u2026' };
    var st = state.syncStatus || {};
    if (st.kind === 'ok') return { kind: 'ok', label: st.text || 'Synced with your Mac' };
    if (st.kind === 'err') return { kind: 'err', label: st.text || 'Sync needs attention \u2014 tap to try again' };
    return { kind: 'pending', label: st.text || 'Saved on this phone \u2014 waiting for your Mac' };
  }

  function syncSlotHtml() {
    return '<span class="sync-slot" id="syncSlot"></span>';
  }

  // Builds, updates or clears the dot in place so status changes do not need
  // a full re-render (pairing, syncing, going offline, coming back).
  function updateSyncIndicator() {
    var slot = document.getElementById('syncSlot');
    if (!slot) return;
    var ind = syncIndicatorState();
    if (!ind) { slot.innerHTML = ''; return; }
    var dot = slot.firstChild;
    if (!dot) {
      slot.innerHTML = '<button type="button" class="sync-dot" data-act="sync-now"><span class="sync-dot-mark" aria-hidden="true"></span></button>';
      dot = slot.firstChild;
    }
    dot.className = 'sync-dot ' + ind.kind;
    dot.setAttribute('aria-label', ind.label);
    dot.setAttribute('title', ind.label);
  }

  var syncAgain = false;
  var syncCallback = null;
  var androidSyncTimer = null;
  var androidPollTimer = null;

  function androidPaired() {
    var s = state.doc.settings || {};
    return state.mode === 'android' && !!window.AndroidBridge && !!s.syncHost && !!s.syncDeviceId && !!s.syncToken;
  }

  function androidNeedsRedeem() {
    var s = state.doc.settings || {};
    return state.mode === 'android' && !!window.AndroidBridge && !!s.syncHost && !s.syncToken && !!s.syncCode;
  }

  function androidRedeem(host, port, code, cb) {
    if (!window.AndroidBridge || typeof window.AndroidBridge.redeemAsync !== 'function') {
      cb({ ok: false, error: 'unreachable' });
      return;
    }
    if (redeemInFlight) {
      cb({ ok: false, error: 'busy' });
      return;
    }
    redeemInFlight = true;
    redeemCallback = cb;
    try {
      window.AndroidBridge.redeemAsync(host, port, code);
    } catch (e) {
      redeemInFlight = false;
      redeemCallback = null;
      cb({ ok: false, error: 'unreachable' });
    }
  }

  window.__gloveskyRedeemResult = function (raw) {
    var cb = redeemCallback;
    redeemInFlight = false;
    redeemCallback = null;
    if (!cb) return;
    var res = null;
    try { res = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { res = null; }
    cb(res || { ok: false, error: 'unreachable' });
  };

  // Older pairings only stored the 6-digit code; swap it for a device token
  // once so existing phones keep syncing after the update.
  function androidUpgradePairing() {
    var s = state.doc.settings;
    if (state.mode !== 'android' || !s.syncHost || s.syncToken || !s.syncCode || redeemInFlight) return;
    var code = String(s.syncCode || '').replace(/\s+/g, '');
    if (!code) return;
    var host = s.syncHost;
    var port = Number(s.syncPort) || 47800;
    androidRedeem(host, port, code, function (res) {
      var st = state.doc.settings;
      if (st.syncHost !== host) return;
      if (res && res.ok && res.deviceId && res.token) {
        st.syncDeviceId = res.deviceId;
        st.syncToken = res.token;
        st.syncCode = '';
        saveDocLocal();
        setSyncStatus('Paired with your Mac. Syncing\u2026', '');
        if (state.view === 'garage') render();
        androidSync(false);
        return;
      }
      var err = res && res.error;
      if (err === 'wrong_pair_code' || err === 'rate_limited') {
        st.syncCode = '';
        saveDocLocal();
        setSyncStatus(err === 'wrong_pair_code'
          ? 'The pairing code changed on your Mac. Pair again to sync.'
          : syncErrorText('rate_limited'), 'err');
        if (state.view === 'garage') render();
      }
    });
  }

  function androidAutoSync() {
    if (state.mode !== 'android') return;
    if (!androidPollTimer) {
      // While the app is open, look for the Mac every 15s so it catches up as
      // soon as the Mac comes on (and picks up Mac-side edits).
      androidPollTimer = setInterval(function () {
        if (document.hidden) return;
        if (androidPaired() && !syncInFlight) androidSync(true);
        else if (androidNeedsRedeem()) androidUpgradePairing();
      }, 15000);
    }
    if (androidPaired()) androidSync(true);
    else if (androidNeedsRedeem()) androidUpgradePairing();
  }

  // A record change was just written to this phone's data.json. Sync shortly
  // after; if the Mac is off, the poll above keeps trying until it is back.
  function androidLocalSaved() {
    if (!androidPaired()) return;
    setSyncStatus('Saved on this phone — syncing with your Mac…', '');
    scheduleAndroidSync(1200);
  }

  function scheduleAndroidSync(delay) {
    if (androidSyncTimer) clearTimeout(androidSyncTimer);
    androidSyncTimer = setTimeout(function () {
      androidSyncTimer = null;
      if (document.hidden) return;
      androidSync(true);
    }, delay);
  }

  function androidSync(silent) {
    if (state.mode !== 'android' || !window.AndroidBridge) return;
    var s = state.doc.settings;
    if (!s.syncHost) {
      if (!silent) setSyncStatus('Enter your Mac\u2019s address first.', 'err');
      return;
    }
    if (!s.syncDeviceId || !s.syncToken) {
      if (androidNeedsRedeem()) { androidUpgradePairing(); return; }
      if (!silent) setSyncStatus('Pair with your Mac first.', 'err');
      return;
    }
    if (syncInFlight) { syncAgain = true; return; }
    if (androidSyncTimer) { clearTimeout(androidSyncTimer); androidSyncTimer = null; }
    syncInFlight = true;
    if (!silent) setSyncStatus('Syncing…', '');
    else updateSyncIndicator();
    var host = s.syncHost;
    var port = Number(s.syncPort) || 47800;
    var deviceId = s.syncDeviceId || '';
    var token = s.syncToken || '';
    var payload = JSON.stringify(state.doc.records);
    var done = function (result) { finishAndroidSync(result, silent); };
    if (typeof window.AndroidBridge.syncAsync === 'function') {
      syncCallback = done;
      try {
        window.AndroidBridge.syncAsync(host, port, deviceId, token, payload);
      } catch (e) {
        syncCallback = null;
        done({ ok: false, error: 'bridge_error' });
      }
      return;
    }
    setTimeout(function () {
      var result = null;
      try {
        result = JSON.parse(window.AndroidBridge.sync(host, port, deviceId, token, payload));
      } catch (e) {
        result = { ok: false, error: 'bridge_error' };
      }
      done(result);
    }, 40);
  }

  window.__gloveskySyncResult = function (raw) {
    var cb = syncCallback;
    syncCallback = null;
    if (!cb) return;
    var result = null;
    try {
      result = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (e) {
      result = { ok: false, error: 'bridge_error' };
    }
    cb(result);
  };

  function finishAndroidSync(result, silent) {
    syncInFlight = false;
    var s = state.doc.settings;
    if (result && result.ok) {
      var before = JSON.stringify(state.doc.records);
      state.doc.records = C.mergeRecords(state.doc.records, result.records || []);
      s.lastSyncAt = Date.now();
      saveDocLocal();
      var changed = JSON.stringify(state.doc.records) !== before;
      setSyncStatus('Synced ' + timeAgo(s.lastSyncAt), 'ok');
      if (changed) render(); else updateSyncStatusDom();
      if (!silent) toast('Synced with your Mac');
    } else {
      var err = result && result.error;
      if (err === 'unknown_device') {
        s.syncDeviceId = '';
        s.syncToken = '';
        saveDocLocal();
        setSyncStatus(syncErrorText(err), 'err');
        if (state.view === 'garage') render(); else updateSyncStatusDom();
        if (!silent) toast(syncErrorText(err));
      } else {
        var loud = err === 'clock_skew' || err === 'unauthorized' || err === 'bad_signature' || err === 'replayed' || err === 'rate_limited';
        if (silent && !loud) {
          setSyncStatus('Saved on this phone — waiting for your Mac.', '');
        } else {
          var msg = syncErrorText(err);
          setSyncStatus(msg, 'err');
          if (!silent) toast(msg);
        }
      }
    }
    if (syncAgain) {
      syncAgain = false;
      scheduleAndroidSync(800);
    }
  }

  function saveAndroidSync(form) {
    var s = state.doc.settings;
    var host = valOf(form, 'syncHost').replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    var port = C.parseNum(valOf(form, 'syncPort'));
    var code = valOf(form, 'syncCode').replace(/\s+/g, '');
    s.syncHost = host;
    s.syncPort = (isNaN(port) || port <= 0) ? 47800 : Math.floor(port);
    s.syncCode = code;
    saveDocLocal();
    if (!host) { setSyncStatus('Enter your Mac\u2019s address first.', 'err'); return; }
    if (code) {
      setSyncStatus('Pairing with your Mac\u2026', '');
      androidRedeem(host, s.syncPort, code, function (res) {
        if (res && res.ok && res.deviceId && res.token) {
          s.syncDeviceId = res.deviceId;
          s.syncToken = res.token;
          s.syncCode = '';
          saveDocLocal();
          setSyncStatus('Paired with your Mac. Syncing\u2026', '');
          if (state.view === 'garage') render();
          androidSync(false);
          return;
        }
        var err = res && res.error;
        if (err === 'wrong_pair_code') setSyncStatus('Pairing code does not match. Check the code in the Mac app (Garage).', 'err');
        else if (err === 'rate_limited') setSyncStatus(syncErrorText('rate_limited'), 'err');
        else setSyncStatus('Could not reach your Mac. Check the address and Wi-Fi.', 'err');
      });
      return;
    }
    if (!s.syncToken) {
      setSyncStatus('Enter the 6-digit pairing code from your Mac.', 'err');
      return;
    }
    androidSync(false);
  }

  // ---------- android pairing: discovery, approval, QR ----------

  function discovering() {
    return !!(state.discovery && state.discovery.status === 'searching');
  }

  function discoverBoxHtml() {
    if (pairing) {
      return '<div class="pair-wait">' +
        '<span class="sync-status">Waiting for you to tap Allow on ' + esc(pairing.name || 'your Mac') + '\u2026</span>' +
        '<button type="button" class="btn btn-subtle btn-sm" data-act="pair-cancel">Cancel</button>' +
      '</div>';
    }
    if (pairChoice && pairChoice.kind === 'discover') {
      return '<div class="pair-confirm">' +
        '<div class="pair-confirm-text"><b>' + esc(pairChoice.name || 'Mac') + '</b><span>' + esc(pairChoice.host) + ':' + esc(String(pairChoice.port)) + '</span></div>' +
        '<div class="pair-confirm-acts">' +
          '<button type="button" class="btn btn-subtle btn-sm" data-act="pair-cancel">Cancel</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="pair-confirm">Pair</button>' +
        '</div>' +
      '</div>';
    }
    if (pairChoice && pairChoice.kind === 'qr') {
      return '<div class="pair-confirm">' +
        '<div class="pair-confirm-text"><b>Mac at ' + esc(pairChoice.host) + '</b><span>Port ' + esc(String(pairChoice.port)) + '</span></div>' +
        '<div class="pair-confirm-acts">' +
          '<button type="button" class="btn btn-subtle btn-sm" data-act="pair-cancel">Cancel</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="pair-confirm">Pair</button>' +
        '</div>' +
      '</div>';
    }
    var d = state.discovery || { status: 'idle', hubs: [], error: '' };
    if (d.status === 'searching') {
      return '<div class="sync-status">Searching this Wi-Fi for your Mac\u2026</div>';
    }
    if (d.status !== 'done') return '';
    if (d.error === 'no_wifi') return '<div class="sync-status err">Join a Wi-Fi network first, then tap Find my Mac.</div>';
    if (d.error) return '<div class="sync-status err">Could not search this Wi-Fi. Try again or enter the address below.</div>';
    if (!d.hubs || !d.hubs.length) {
      return '<div class="sync-status">No Mac found. Make sure Glovesky is open on your Mac and both are on the same Wi-Fi.</div>';
    }
    return '<div class="hub-list">' + d.hubs.map(function (h) {
      return '<button type="button" class="hub-item" data-act="pair-choose" data-host="' + esc(h.host) + '" data-port="' + esc(String(h.port || 47800)) + '" data-name="' + esc(h.name || 'Mac') + '">' +
        '<span class="hub-mark">' + icon('car') + '</span>' +
        '<span class="hub-main"><span class="hub-name">' + esc(h.name || 'Mac') + '</span><span class="hub-sub">' + esc(h.host) + '</span></span>' +
        icon('chevronRight', 'hub-chev') +
      '</button>';
    }).join('') + '</div>';
  }

  function updateDiscoverDom() {
    var box = $('discoverBox');
    if (box) box.innerHTML = discoverBoxHtml();
    var btns = document.querySelectorAll('[data-act="discover"], [data-act="scan-qr"]');
    var busy = !!pairing || discovering() || !!pairChoice;
    for (var i = 0; i < btns.length; i++) btns[i].disabled = busy;
  }

  function currentSyncPort() {
    var el = $('syncPort');
    var n = C.parseNum(el ? el.value : (state.doc.settings.syncPort || 47800));
    if (isNaN(n) || n <= 0 || n > 65535) return 47800;
    return Math.floor(n);
  }

  function startDiscover() {
    if (!window.AndroidBridge || typeof window.AndroidBridge.discoverAsync !== 'function') return;
    if (pairing || discovering()) return;
    if (discoverTimer) { clearTimeout(discoverTimer); discoverTimer = null; }
    pairChoice = null;
    state.discovery = { status: 'searching', hubs: [], error: '' };
    setSyncStatus('Searching this Wi-Fi for your Mac\u2026', '');
    updateDiscoverDom();
    discoverTimer = setTimeout(function () {
      discoverTimer = null;
      if (!discovering()) return;
      state.discovery = { status: 'done', hubs: [], error: 'timeout' };
      updateDiscoverDom();
      setSyncStatus('The search took too long. Try again.', 'err');
    }, 12000);
    try {
      window.AndroidBridge.discoverAsync(currentSyncPort());
    } catch (e) {
      if (discoverTimer) { clearTimeout(discoverTimer); discoverTimer = null; }
      state.discovery = { status: 'done', hubs: [], error: 'failed' };
      updateDiscoverDom();
      setSyncStatus('Could not search this Wi-Fi. Try again.', 'err');
    }
  }

  window.__gloveskyDiscoverResult = function (raw) {
    if (discoverTimer) { clearTimeout(discoverTimer); discoverTimer = null; }
    if (state.mode !== 'android') return;
    var res = null;
    try { res = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { res = null; }
    if (!res || !res.ok) {
      state.discovery = { status: 'done', hubs: [], error: (res && res.error) || 'failed' };
    } else {
      state.discovery = { status: 'done', hubs: res.hubs || [], error: '' };
    }
    updateDiscoverDom();
    var d = state.discovery;
    if (d.error === 'no_wifi') setSyncStatus('Join a Wi-Fi network first.', 'err');
    else if (d.error === 'timeout') setSyncStatus('The search took too long. Try again.', 'err');
    else if (d.error) setSyncStatus('Could not search this Wi-Fi. Try again.', 'err');
    else if (!d.hubs.length) setSyncStatus('No Mac found on this Wi-Fi.', 'err');
    else setSyncStatus('Found ' + plural(d.hubs.length, 'Mac', 'Macs') + ' \u2014 tap one to pair.', '');
  };

  function startPair(host, port, name) {
    if (!window.AndroidBridge || typeof window.AndroidBridge.pairAsync !== 'function') return;
    cancelPair();
    pairing = { host: host, port: port || 47800, name: name || 'Mac' };
    setSyncStatus('Pairing\u2026', '');
    updateDiscoverDom();
    var dev = state.deviceId || 'android-device';
    try {
      window.AndroidBridge.pairAsync(host, port || 47800, dev);
    } catch (e) {
      pairing = null;
      updateDiscoverDom();
      setSyncStatus('Could not ask your Mac to pair.', 'err');
    }
  }

  function cancelPair(showIdle) {
    if (!pairing) return;
    pairing = null;
    if (window.AndroidBridge && typeof window.AndroidBridge.pairCancel === 'function') {
      try { window.AndroidBridge.pairCancel(); } catch (e) { /* ignore */ }
    }
    updateDiscoverDom();
    if (showIdle) setSyncStatus('Pairing cancelled.', '');
  }

  window.__gloveskyPairResult = function (raw) {
    if (!pairing || state.mode !== 'android') return;
    var res = null;
    try { res = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { res = null; }
    var p = pairing;
    pairing = null;
    var status = res && res.status;
    if (res && res.ok && status === 'approved') {
      if (!res.token || !res.deviceId) {
        updateDiscoverDom();
        setSyncStatus('Your Mac did not send a device key. Pair again.', 'err');
        return;
      }
      var s = state.doc.settings;
      s.syncHost = p.host;
      s.syncPort = p.port;
      s.syncDeviceId = String(res.deviceId || '');
      s.syncToken = String(res.token || '');
      s.syncCode = '';
      saveDocLocal();
      state.discovery = { status: 'idle', hubs: [], error: '' };
      setSyncStatus('Paired with ' + p.name + '. Syncing\u2026', '');
      if (state.view === 'garage') render(); else updateDiscoverDom();
      androidSync(false);
      return;
    }
    updateDiscoverDom();
    if (status === 'denied') setSyncStatus('Pairing was declined on your Mac.', 'err');
    else if (status === 'busy') setSyncStatus('Your Mac has too many pairing requests right now. Wait a moment and try again.', 'err');
    else if (status === 'unreachable') setSyncStatus('Could not reach your Mac. Check that both are on the same Wi-Fi.', 'err');
    else setSyncStatus('No answer from your Mac. Try again.', 'err');
  };

  function startQrScan() {
    if (!window.AndroidBridge || typeof window.AndroidBridge.scanQr !== 'function') return;
    if (pairing) return;
    scanPrevStatus = state.syncStatus ? { kind: state.syncStatus.kind, text: state.syncStatus.text } : null;
    setSyncStatus('Point the camera at the QR code in Glovesky on your Mac\u2026', '');
    try {
      window.AndroidBridge.scanQr();
    } catch (e) {
      setSyncStatus('Could not open the camera.', 'err');
    }
  }

  // Only pair over the local network: a QR code is just text, so a foreign
  // address in it must not send this phone's records to the internet.
  function isPrivateHost(host) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(host || '').trim());
    if (!m) return false;
    var p = [];
    for (var i = 1; i <= 4; i++) {
      if (m[i].length > 1 && m[i].charAt(0) === '0') return false;
      var n = parseInt(m[i], 10);
      if (isNaN(n) || n > 255) return false;
      p.push(n);
    }
    return p[0] === 10 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) || (p[0] === 169 && p[1] === 254);
  }

  function applyQrPair(host, port, code) {
    if (!isPrivateHost(host)) {
      setSyncStatus('That QR code points outside your local network \u2014 not pairing.', 'err');
      return;
    }
    if (!window.AndroidBridge || typeof window.AndroidBridge.redeemAsync !== 'function') {
      setSyncStatus('Could not pair. Update the app and try again.', 'err');
      return;
    }
    cancelPair();
    setSyncStatus('Pairing with your Mac\u2026', '');
    androidRedeem(host, port, code, function (res) {
      if (res && res.ok && res.deviceId && res.token) {
        var s = state.doc.settings;
        s.syncHost = host;
        s.syncPort = port;
        s.syncDeviceId = res.deviceId;
        s.syncToken = res.token;
        s.syncCode = '';
        saveDocLocal();
        state.discovery = { status: 'idle', hubs: [], error: '' };
        setSyncStatus('Paired with your Mac. Syncing\u2026', '');
        if (state.view === 'garage') render(); else updateDiscoverDom();
        androidSync(false);
        return;
      }
      var err = res && res.error;
      if (err === 'wrong_pair_code') setSyncStatus('That QR code has expired. Show a new code on your Mac and scan again.', 'err');
      else if (err === 'rate_limited') setSyncStatus('Too many tries. Wait a minute and try again.', 'err');
      else setSyncStatus('Could not reach your Mac. Check that both are on the same Wi-Fi.', 'err');
    });
  }

  function parsePairText(text) {
    var m = /^glovesky:\/\/pair\?([^#]+)/i.exec(String(text || '').trim());
    if (!m) return null;
    var q = {};
    m[1].split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i <= 0) return;
      var raw = kv.slice(i + 1);
      var val = raw;
      // A malformed percent-escape in a scanned code must not throw out of the handler.
      try { val = decodeURIComponent(raw); } catch (e) { val = raw; }
      q[kv.slice(0, i).toLowerCase()] = val;
    });
    var host = String(q.h || '').trim();
    var port = C.parseNum(q.p);
    var code = String(q.c || '').replace(/\D/g, '');
    if (!host || !code) return null;
    if (isNaN(port) || port <= 0 || port > 65535) port = 47800;
    return { host: host, port: Math.floor(port), code: code };
  }

  window.__gloveskyBackupResult = function (raw) {
    var res = null;
    try { res = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { res = null; }
    var isReport = !!(res && res.kind === 'report');
    if (res && res.ok) {
      haptic('success');
      toast(isReport ? 'Report saved' : 'Backup saved');
    } else if (!res || res.error !== 'cancelled') {
      toast(isReport ? 'Could not save the report.' : 'Could not save the backup.');
    }
  };

  window.__gloveskyQrResult = function (raw) {
    if (state.mode !== 'android') return;
    var res = null;
    try { res = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { res = null; }
    if (!res || !res.ok) {
      var err = res && res.error;
      if (err === 'cancelled') {
        if (scanPrevStatus) setSyncStatus(scanPrevStatus.text, scanPrevStatus.kind);
        return;
      }
      if (err === 'no_permission') setSyncStatus('Allow camera access to scan the QR code, or use Find my Mac.', 'err');
      else if (err === 'no_camera') setSyncStatus('No camera found. Use Find my Mac instead.', 'err');
      else setSyncStatus('Could not read a QR code. Hold the code steady and try again.', 'err');
      return;
    }
    var p = parsePairText(res.text);
    if (!p) { setSyncStatus('That QR code is not a Glovesky pairing code.', 'err'); return; }
    if (!isPrivateHost(p.host)) { setSyncStatus('That QR code points outside your local network \u2014 not pairing.', 'err'); return; }
    cancelPair();
    pairChoice = { kind: 'qr', host: p.host, port: p.port, code: p.code };
    setSyncStatus('Check the Mac at ' + p.host + ' and tap Pair.', '');
    if (state.view === 'garage') render(); else updateDiscoverDom();
  };

  // Returning to the app or regaining Wi-Fi: try the Mac right away.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (androidPaired() && !syncInFlight) androidSync(true);
    else if (androidNeedsRedeem()) androidUpgradePairing();
  });
  window.addEventListener('scroll', function () {
    noticeScroll();
    updateTabScrollFluid();
  }, { passive: true });
  window.addEventListener('resize', function () {
    if (document.querySelector('[data-line-stops]')) layoutServiceLine();
    alignTabLens(tabActiveIndex(), true);
  });
  // Android draws edge-to-edge without resizing the page for the keyboard; keep
  // the focused field in view above it.
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA')) return;
    if (document.documentElement.getAttribute('data-platform') !== 'android') return;
    setTimeout(function () {
      if (document.activeElement === t) { try { t.scrollIntoView({ block: 'center' }); } catch (err) { /* ignore */ } }
    }, 250);
  });
  window.addEventListener('online', function () {
    if (androidPaired() && !syncInFlight) androidSync(true);
    else if (androidNeedsRedeem()) androidUpgradePairing();
  });
  window.__gloveskyOnResume = function () {
    if (androidPaired() && !syncInFlight) androidSync(true);
    else if (androidNeedsRedeem()) androidUpgradePairing();
    syncReminderAlarms();
  };

  // Notification actions from the Android shell: open the Reminders section
  // (content tap) or mark the reminder done (Done action). The notification
  // payload is {action: "open_reminders"|"reminder_done", id}.
  function focusReminderCard(id) {
    if (!id) return;
    var card = null;
    var cards = document.querySelectorAll('.rem[data-rem-id]');
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-rem-id') === id) { card = cards[i]; break; }
    }
    if (!card) return;
    var details = card.closest ? card.closest('details') : null;
    if (details) details.open = true;
    card.classList.add('rem-flash');
    try { card.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); } catch (e) { /* ignore */ }
    setTimeout(function () { card.classList.remove('rem-flash'); }, 1700);
  }

  window.__gloveskyNotificationAction = function (raw) {
    var data = null;
    try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { data = null; }
    if (!data || !data.action) return;
    var id = String(data.id || '');
    var rec = id ? findLive(id) : null;
    if (rec && rec.vehicleId) {
      var cur = currentVehicle();
      if (!cur || cur.id !== rec.vehicleId) {
        var tv = C.vehicleById(state.doc.records, rec.vehicleId);
        if (tv) { state.prefs.selectedVehicleId = tv.id; savePrefs(); }
      }
    }
    if (data.action === 'reminder_done' && rec && rec.type === 'reminder') {
      state.view = 'reminders';
      markReminderDone(id);
      setTimeout(function () { focusReminderCard(id); }, 80);
      return;
    }
    if (data.action === 'open_reminders' || data.action === 'reminder_done') {
      if (!currentVehicle()) return;
      if (state.view !== 'reminders') {
        state.view = 'reminders';
        renderFluid();
      } else {
        render();
      }
      setTimeout(function () { focusReminderCard(id); }, 80);
    }
  };

  // Android system Back: close the open sheet/menu, else return to the
  // Dashboard; false lets the shell leave the app.
  window.__gloveskyBack = function () {
    if (closeTopModal()) return true;
    if (state.mode === 'android' && currentVehicle() && state.view !== 'dash') {
      state.view = 'dash';
      renderFluid();
      return true;
    }
    return false;
  };

  // ---------- mac: pairing requests from the phone ----------

  function checkPairRequests() {
    if (state.mode !== 'server') return;
    fetch('/api/v1/ui-pair/requests', { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (data) {
      if (!data || !data.ok) return;
      var next = Array.isArray(data.requests) ? data.requests : [];
      if (JSON.stringify(next) === JSON.stringify(state.pairRequests)) return;
      state.pairRequests = next;
      updatePairPrompt();
    }).catch(function () { /* ignore */ });
  }

  function updatePairPrompt() {
    var root = $('pairPromptRoot');
    if (!root) return;
    var req = (state.pairRequests || [])[0];
    if (!req) { root.innerHTML = ''; return; }
    root.innerHTML = '<div class="pair-prompt" role="dialog" aria-label="Pair request">' +
      '<span class="pair-prompt-ic">' + icon('sync') + '</span>' +
      '<div class="pair-prompt-text"><b>' + esc(req.deviceName || 'Android phone') + '</b><span>wants to sync with this Mac</span></div>' +
      '<div class="pair-prompt-acts">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="pair-decision" data-id="' + esc(req.id) + '" data-allow="0">Deny</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="pair-decision" data-id="' + esc(req.id) + '" data-allow="1">Allow</button>' +
      '</div>' +
    '</div>';
  }

  function decidePair(id, allow) {
    if (state.mode !== 'server' || !id) return;
    var req = null;
    (state.pairRequests || []).forEach(function (q) { if (q.id === id) req = q; });
    var name = (req && req.deviceName) || 'your phone';
    fetch('/api/v1/ui-pair/decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id, allow: !!allow })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
      state.pairRequests = (state.pairRequests || []).filter(function (q) { return q.id !== id; });
      updatePairPrompt();
      checkPairRequests();
      if (res && res.ok) toast(allow ? ('Paired with ' + name) : 'Pair request declined');
      if (res && res.ok && allow) window.__gloveskyRemoteChange();
    }).catch(function () { /* ignore */ });
  }

  // ---------- toast ----------

  function toast(msg, opts) {
    var root = $('toastRoot');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast';
    var text = document.createElement('span');
    text.textContent = msg;
    el.appendChild(text);
    var timer = null;
    function dismiss() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    if (opts && opts.actionLabel && typeof opts.onAction === 'function') {
      el.className += ' toast-action';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-btn';
      btn.textContent = opts.actionLabel;
      btn.addEventListener('click', function () {
        dismiss();
        opts.onAction();
      });
      el.appendChild(btn);
      timer = setTimeout(dismiss, 6500);
    } else {
      timer = setTimeout(dismiss, 2800);
    }
    root.appendChild(el);
  }

  // ---------- event delegation ----------

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('[data-act]');
    if (!el) return;
    lastClickTarget = el;
    var act = el.getAttribute('data-act');

    if (act === 'backdrop') {
      if (t === el) closeModal();
      return;
    }
    if (act === 'nav') {
      e.preventDefault();
      var view = el.getAttribute('data-view');
      if (view && view !== state.view) {
        haptic('light');
        state.view = view;
        renderFluid();
      }
      return;
    }
    if (act === 'add') { e.preventDefault(); openAdd(el.getAttribute('data-type')); return; }
    if (act === 'add-menu') { e.preventDefault(); openAddMenu(); return; }
    if (act === 'add-pick') {
      e.preventDefault();
      var ty = el.getAttribute('data-type');
      closeModal();
      openAdd(ty);
      return;
    }
    if (act === 'edit') {
      e.preventDefault();
      var rec = findLive(el.getAttribute('data-id'));
      if (!rec) { render(); return; }
      if (el.getAttribute('data-type') === 'fuel') openFillUpModal(rec);
      else openEdit(rec);
      return;
    }
    if (act === 'stop-group') {
      e.preventDefault();
      openStopGroup(lineGroups[Number(el.getAttribute('data-group'))]);
      return;
    }
    if (act === 'delete-vehicle') {
      e.preventDefault();
      var rv = findLive(el.getAttribute('data-id'));
      if (rv) requestDeleteVehicle(rv);
      return;
    }
    if (act === 'sync-now') {
      e.preventDefault();
      if (!androidPaired() || syncInFlight) return;
      androidSync(false);
      return;
    }
    if (act === 'close-modal') { e.preventDefault(); closeModal(); return; }
    if (act === 'modal-delete') { e.preventDefault(); if (modalHandlers.onDelete) modalHandlers.onDelete(); return; }
    if (act === 'costs-tab') {
      e.preventDefault();
      var ctab = el.getAttribute('data-tab');
      state.costsTab = ctab === 'income' ? 'income' : (ctab === 'fuel' ? 'fuel' : 'costs');
      if (state.view !== 'costs') { state.view = 'costs'; renderFluid(); }
      else render();
      return;
    }
    if (act === 'appearance') {
      e.preventDefault();
      var mode = el.getAttribute('data-mode');
      if (mode && mode !== state.prefs.appearance) {
        applyAppearance(mode);
        savePrefs();
        render();
      }
      return;
    }
    if (act === 'period') {
      state.period = el.getAttribute('data-preset') || 'month';
      render();
      return;
    }
    if (act === 'done') {
      e.preventDefault();
      e.stopPropagation();
      markReminderDone(el.getAttribute('data-id'));
      return;
    }
    if (act === 'select-vehicle') {
      state.prefs.selectedVehicleId = el.getAttribute('data-id');
      savePrefs();
      state.view = 'dash';
      renderFluid(true);
      toast('Switched vehicle');
      return;
    }
    if (act === 'discover') { e.preventDefault(); startDiscover(); return; }
    if (act === 'scan-qr') { e.preventDefault(); startQrScan(); return; }
    if (act === 'pair-choose') {
      e.preventDefault();
      var pPort = C.parseNum(el.getAttribute('data-port'));
      pairChoice = {
        kind: 'discover',
        host: el.getAttribute('data-host') || '',
        port: (isNaN(pPort) || pPort <= 0) ? 47800 : Math.floor(pPort),
        name: el.getAttribute('data-name') || 'Mac'
      };
      updateDiscoverDom();
      return;
    }
    if (act === 'pair-confirm') {
      e.preventDefault();
      if (!pairChoice) return;
      var choice = pairChoice;
      pairChoice = null;
      if (choice.kind === 'discover') startPair(choice.host, choice.port, choice.name);
      else if (choice.kind === 'qr') applyQrPair(choice.host, choice.port, choice.code);
      return;
    }
    if (act === 'pair-cancel') {
      e.preventDefault();
      if (pairChoice) {
        pairChoice = null;
        updateDiscoverDom();
        setSyncStatus('Pairing cancelled.', '');
        return;
      }
      cancelPair(true);
      return;
    }
    if (act === 'pair-decision') {
      e.preventDefault();
      decidePair(el.getAttribute('data-id') || '', el.getAttribute('data-allow') === '1');
      return;
    }
    if (act === 'rotate-code') {
      e.preventDefault();
      fetch('/api/v1/ui-pair/rotate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
        if (!res || !res.ok) { toast('Could not change the pairing code.'); return; }
        if (state.meta) state.meta.pairCode = res.pairCode;
        render();
        toast('New pairing code set');
      }).catch(function () { toast('Could not change the pairing code.'); });
      return;
    }
    if (act === 'forget-device') {
      e.preventDefault();
      var devId = el.getAttribute('data-id') || '';
      if (!devId) return;
      fetch('/api/v1/ui-devices/forget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: devId })
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
        if (!res || !res.ok) { toast('Could not forget that phone.'); return; }
        if (state.meta) state.meta.devices = res.devices || [];
        render();
        toast('Phone forgotten');
      }).catch(function () { toast('Could not forget that phone.'); });
      return;
    }
    if (act === 'export') { e.preventDefault(); exportBackup(); return; }
    if (act === 'export-report') { e.preventDefault(); exportReport(el.getAttribute('data-format')); return; }
    if (act === 'import') {
      e.preventDefault();
      pickImport('backup');
      return;
    }
    if (act === 'import-drivvo') {
      e.preventDefault();
      pickImport('drivvo');
      return;
    }
    if (act === 'import-fuelio') {
      e.preventDefault();
      pickImport('fuelio');
      return;
    }
    if (act === 'add-item') {
      e.preventDefault();
      var rows = $('itemRows');
      if (rows) {
        rows.insertAdjacentHTML('beforeend', itemRowHtml({ name: '', cost: '' }));
        var inputs = rows.querySelectorAll('.item-name');
        var last = inputs[inputs.length - 1];
        if (last) last.focus();
        var f = rows.closest('form');
        if (f) f.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    if (act === 'remove-item') {
      e.preventDefault();
      var row = el.closest('.item-row');
      if (!row) return;
      var rowsEl = row.parentNode;
      var form = row.closest('form');
      if (rowsEl && rowsEl.querySelectorAll('.item-row').length <= 1) {
        Array.prototype.forEach.call(row.querySelectorAll('input'), function (inp) { inp.value = ''; });
      } else if (row.parentNode) {
        row.parentNode.removeChild(row);
      }
      if (form) form.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('[data-change]');
    if (!el) return;
    var what = el.getAttribute('data-change');
    if (what === 'vehicle') {
      state.prefs.selectedVehicleId = el.value;
      savePrefs();
      renderFluid(true);
      return;
    }
    if (what === 'currency') {
      var code = C.normalizeCurrency(el.value);
      state.prefs.currency = code;
      savePrefs();
      render();
      var name = C.currencyName(code);
      toast('Currency set to ' + code + ' (' + C.currencySymbol(code) + ')' + (name ? ' — ' + name : ''));
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (form && form.id === 'syncForm') {
      e.preventDefault();
      saveAndroidSync(form);
    }
  });

  function closeTopModal() {
    var wraps = document.querySelectorAll('#modalRoot .modal-backdrop');
    if (!wraps.length) return false;
    var top = wraps[wraps.length - 1];
    if (top.classList.contains('closing')) return true;
    if (wraps.length > 1) { dismissConfirm(top, null); return true; }
    closeModal();
    return true;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') { trapFocus(e); return; }
    if (e.key !== 'Escape') return;
    closeTopModal();
  });

  (function wireImport() {
    var input = $('importFile');
    if (!input) return;
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        applyImportText(reader.result, importMode);
      };
      reader.onerror = function () { toast('Could not read that file.'); };
      reader.readAsText(file);
      input.value = '';
    });
  })();

  // ---------- go ----------

  wireTabGlass();
  wireModalScrollLock();
  load();
})();

