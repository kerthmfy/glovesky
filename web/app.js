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

  // Text-only wordmark: bespoke geometric caps with the V drawn as a
  // forked wrench / holder tool — pin tips, pivot boss and a handle tail
  // reaching above the cap line and below the baseline.
  function wordmark() {
    return '<svg class="wordmark" viewBox="0 0 200 62" role="img" aria-label="Glovesky" fill="none" stroke="currentColor" stroke-width="7.2" stroke-linecap="butt" stroke-linejoin="round">' +
      '<path d="M 26 20.8 A 11.6 11.6 0 1 0 29.4 29 H 17.5 M 45 12 V 46 H 60 M 73.8 5.5 L 84 44.5 L 94.2 5.5 M 84 44.5 V 57 M 73.4 5.8 L 68.3 4.2 M 94.6 5.8 L 99.5 4.2 M 84 44.5 m -3.7 0 a 3.7 3.7 0 1 0 7.4 0 a 3.7 3.7 0 1 0 -7.4 0 M 123 19 C 121.5 14 110 13 108.2 20 C 106.6 26.4 114 27.8 117 28.8 C 120.4 30 124 32.6 122.8 38 C 121.4 44.2 110 44.4 106.8 39.2 M 140 12 V 46 M 157 12 L 141 29 L 157 46 M 171 12 L 182 29.5 L 193 12 M 182 29.5 V 46"/>' +
    '</svg>';
  }

  // ---------- state ----------

  var state = {
    mode: 'local',
    doc: C.normalizeDoc(null),
    prefs: { currency: C.DEFAULT_CURRENCY, selectedVehicleId: '', appearance: 'system' },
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

  var syncInFlight = false;
  var importMode = 'backup';
  var pairing = null;
  var pairChoice = null;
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

  function saveDocLocal() {
    state.doc.settings.currency = state.prefs.currency;
    state.doc.settings.selectedVehicleId = state.prefs.selectedVehicleId;
    state.doc.settings.appearance = state.prefs.appearance;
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
      if (state.mode === 'android') androidLocalSaved();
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
      var merged = C.mergeRecords(state.doc.records, data.records);
      if (JSON.stringify(merged) !== JSON.stringify(state.doc.records)) {
        state.doc.records = merged;
        render();
      }
    }).catch(function () { /* ignore */ });
  };

  function savePrefs() {
    state.doc.settings.currency = state.prefs.currency;
    state.doc.settings.selectedVehicleId = state.prefs.selectedVehicleId;
    state.doc.settings.appearance = state.prefs.appearance;
    if (state.mode === 'server') {
      fetch('/api/v1/ui-prefs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefs: { currency: state.prefs.currency, selectedVehicleId: state.prefs.selectedVehicleId, appearance: state.prefs.appearance } })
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
    finishBoot();
  }

  function fillDatalists() {
    var dl = $('serviceTypeList');
    if (!dl) return;
    dl.innerHTML = C.SERVICE_TYPES.map(function (t) { return '<option value="' + esc(t) + '"></option>'; }).join('');
  }

  function finishBoot() {
    fillDatalists();
    applyAppearance(state.prefs.appearance);
    render();
    if (state.mode === 'android') androidAutoSync();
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
    el.innerHTML = brand + '<div class="vehicle-switch">' + vehicleSelectHtml(v, 'vehicleSelectMobile', false) + '</div>';
  }

  function renderTabbar(v) {
    var el = $('tabbar');
    if (!el) return;
    if (!v) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = '';
    el.innerHTML = navList(v).map(function (it) {
      var label = it.id === 'dash' ? 'Home' : it.label;
      var on = state.view === it.id;
      var name = label + (it.badge ? ', ' + it.badge + ' need attention' : '');
      return '<button class="tab-item' + (on ? ' active' : '') + '" data-act="nav" data-view="' + it.id + '" aria-label="' + esc(name) + '" title="' + esc(label) + '"' + (on ? ' aria-current="page"' : '') + '>' +
        icon(on ? it.icon : SECTION_ICON[it.id][0]) +
        '<span class="tab-label" aria-hidden="true">' + esc(label) + '</span>' +
        (it.badge ? '<span class="nav-count">' + it.badge + '</span>' : '') + '</button>';
    }).join('');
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
      syncNativeView('');
      main.innerHTML = renderOnboarding();
      return;
    }
    var view = state.view;
    renderedView = view;
    main.innerHTML = viewHtml(v, view);
    layoutServiceLine();
    var key = view + '|' + v.id;
    if (key !== lastViewKey) {
      lastViewKey = key;
      try { window.scrollTo(0, 0); } catch (err) { /* ignore */ }
    }
    syncNativeView(view);
    updateSyncStatusDom();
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
    return '<div class="rem s-' + status.state + '">' +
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
    var tab = state.costsTab === 'income' ? 'income' : 'costs';
    var type = tab === 'income' ? 'income' : 'expense';
    var list = C.entriesOfType(recs, v.id, type).sort(newestFirst);
    var t = today();
    var monthB = C.periodBounds('month', t);
    var yearB = C.periodBounds('year', t);
    var mTot = C.totals(recs, v.id, monthB.from, monthB.to);
    var yTot = C.totals(recs, v.id, yearB.from, yearB.to);
    var monthVal = tab === 'income' ? mTot.income : mTot.expenses;
    var yearVal = tab === 'income' ? yTot.income : yTot.expenses;
    var costCount = C.entriesOfType(recs, v.id, 'expense').length;
    var incomeCount = C.entriesOfType(recs, v.id, 'income').length;

    var seg = '<div class="seg" role="group" aria-label="Costs or income">' +
      '<button class="' + (tab === 'costs' ? 'active' : '') + '" data-act="costs-tab" data-tab="costs" aria-pressed="' + (tab === 'costs') + '">Costs <span class="count">' + costCount + '</span></button>' +
      '<button class="' + (tab === 'income' ? 'active' : '') + '" data-act="costs-tab" data-tab="income" aria-pressed="' + (tab === 'income') + '">Income <span class="count">' + incomeCount + '</span></button>' +
    '</div>';

    var head = '<div class="page-head"><div><h1>Costs</h1><p class="page-sub">What was not a service visit: insurance, registration, fuel, tolls. Plus any income you want to set against the vehicle.</p></div>' +
      '<div class="page-actions">' + addButton(type, tab === 'income' ? 'Add income' : 'Add cost') + '</div></div>';

    var summary = '<p class="summary-line">This month <b>' + money(monthVal) + '</b> · This year <b>' + money(yearVal) + '</b></p>';

    var emptyText = tab === 'income'
      ? 'Track rideshare or delivery earnings, reimbursements, anything that offsets the car. They feed the balance and income charts in Reports.'
      : 'Insurance, registration, tax, fuel, tolls, parking, fines — log them here so Reports shows the true cost.';
    var emptyBtn = tab === 'income' ? 'Add income' : 'Add cost';
    var body = list.length
      ? '<div class="card"><div class="rows">' + list.map(function (r) { return entryRowHtml(r, v, true); }).join('') + '</div></div>'
      : emptyCard('receipt', tab === 'income' ? 'No income logged yet' : 'No costs logged yet', emptyText, emptyBtn, type);

    return head + seg + '<div class="mt-12">' + summary + body + '</div>';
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

    return '<div class="page-head"><div><h1>Reports</h1><p class="page-sub">Cost, income and balance for the period, per day and per kilometre, with the month-by-month picture.</p></div></div>' +
      '<div class="report-top">' + chips + note + '</div>' +
      cards + chart + bdHtml;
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
      '<select id="currencyInput" data-change="currency">' + opts + '</select>' +
      '<span class="hint">Used for every amount, on this device.</span></div>' +
    '</div></div>';
  }

  function backupCardHtml() {
    return '<div class="card"><div class="card-pad">' +
      '<div class="panel-title">Backup &amp; import</div>' +
      '<p class="panel-desc">A backup is one JSON file with every vehicle, service, cost, income and reminder. Importing merges it with what is already here.</p>' +
      '<p class="panel-desc">Coming from Drivvo? In its import sheet choose File → Download → CSV, then bring it in here: fill-ups become Fuel costs and services, costs and income keep their dates, odometers and amounts.</p>' +
      '<div class="btn-row mt-12">' +
        '<button class="btn btn-ghost" data-act="export">' + icon('download') + '<span>Export backup</span></button>' +
        '<button class="btn btn-ghost" data-act="import">' + icon('upload') + '<span>Import backup</span></button>' +
        '<button class="btn btn-ghost" data-act="import-drivvo">' + icon('upload') + '<span>Import from Drivvo</span></button>' +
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
      return '<div class="card"><div class="card-pad">' +
        '<div class="panel-title">Sync with Android</div>' +
        '<p class="panel-desc">Open Glovesky on your phone and tap Find my Mac, scan this code, or enter the address and pairing code below. Both devices need to be on the same Wi-Fi.</p>' +
        '<div class="sync-top">' +
          '<div class="sync-block">' +
            '<div class="kv"><span class="k">Address and port</span><div class="addr-list">' + addrHtml + '</div></div>' +
            '<div class="kv"><span class="k">Pairing code</span><div class="pair-code"><span class="code">' + esc(m.pairCode || '------') + '</span></div></div>' +
            '<div class="sync-note">This Mac keeps the main copy' + (m.dataPath ? ' in ' + esc(shortenPath(m.dataPath)) : '') + '. Services, costs, income and reminders merge both ways each time the phone syncs.</div>' +
          '</div>' +
          qrBlock +
        '</div>' +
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
                '<div class="field"><label for="syncHost">Mac address</label><input id="syncHost" name="syncHost" inputmode="decimal" autocomplete="off" placeholder="192.168.1.20" value="' + esc(s.syncHost || '') + '"></div>' +
                '<div class="field"><label for="syncPort">Port</label><input id="syncPort" name="syncPort" inputmode="numeric" autocomplete="off" placeholder="47800" value="' + esc(String(s.syncPort || 47800)) + '"></div>' +
                '<div class="field span-2"><label for="syncCode">Pairing code</label><input id="syncCode" name="syncCode" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="6 digits from the Mac app" value="' + esc(s.syncCode || '') + '"></div>' +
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

  function openModal(opts) {
    closeModal();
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
    modalHandlers = { onSubmit: opts.onSubmit || null, onDelete: opts.onDelete || null };
    var form = $('modalForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (modalHandlers.onSubmit) modalHandlers.onSubmit(form);
    });
    if (opts.onMount) opts.onMount(form);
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

  function closeModal() {
    var root = $('modalRoot');
    if (root) root.innerHTML = '';
    modalHandlers = { onSubmit: null, onDelete: null };
    restoreFocus();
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
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) { wrap.remove(); restoreFocus(); return; }
      var btn = e.target.closest('[data-confirm]');
      if (!btn) return;
      if (btn.getAttribute('data-confirm') === 'ok') { wrap.remove(); restoreFocus(); onConfirm(); }
      else { wrap.remove(); restoreFocus(); }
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
    return fieldWrap(label, name, '<input id="f_' + name + '" name="' + name + '" autocomplete="off" ' + (attrs || '') + ' value="' + esc(value == null ? '' : value) + '">', opts);
  }
  function dateField(label, name, value, opts) {
    return fieldWrap(label, name, '<input id="f_' + name + '" name="' + name + '" type="date" value="' + esc(value || '') + '">', opts);
  }
  function selectField(label, name, options, value, opts) {
    var html = '<select id="f_' + name + '" name="' + name + '">' + options.map(function (o) {
      var v = typeof o === 'string' ? o : o.value;
      var t = typeof o === 'string' ? o : o.label;
      return '<option value="' + esc(v) + '"' + (String(value) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('') + '</select>';
    return fieldWrap(label, name, html, opts);
  }
  function textareaField(label, name, value, placeholder) {
    return fieldWrap(label, name, '<textarea id="f_' + name + '" name="' + name + '" placeholder="' + esc(placeholder || '') + '">' + esc(value || '') + '</textarea>', { span: true });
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
      ['service', 'wrench', 'petrol', 'Service', 'Oil change, tires, brakes — with odometer and shop'],
      ['expense', 'receipt', 'copper', 'Cost', 'Insurance, registration, fuel, tolls'],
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
        toast(existing ? 'Vehicle updated' : (wasEmpty ? 'Vehicle added' : 'Vehicle added'));
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete ' + (existing.name || 'this vehicle') + '?',
          'Its services, costs, income and reminders are deleted with it, and the deletion syncs to your other devices.',
          'Delete vehicle', function () {
            deleteVehicleCascade(existing);
            render();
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
        fieldWrap('Odometer (' + u + ')', 'odometer', '<input id="f_odometer" name="odometer" inputmode="decimal" autocomplete="off" placeholder="e.g. ' + esc(C.group(latest || 52000, 0)) + '" value="' + esc(s.odometer === '' || s.odometer == null ? '' : s.odometer) + '">', { warn: true }) +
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
        '<input id="f_discount" name="discount" class="input-medium" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(s.discount ? String(s.discount) : '') + '">' +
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
        toast(existing ? 'Service updated' : 'Service logged');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this service?', 'Removing it updates totals and reports on every synced device.', 'Delete service', function () {
          deleteRecord(existing);
          render();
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
        toast(existing ? 'Cost updated' : 'Cost added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this cost?', 'Removing it updates totals and reports on every synced device.', 'Delete cost', function () {
          deleteRecord(existing);
          render();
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
        toast(existing ? 'Income updated' : 'Income added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this income entry?', 'Removing it updates totals and reports on every synced device.', 'Delete income', function () {
          deleteRecord(existing);
          render();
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
        toast(existing ? 'Reminder updated' : 'Reminder added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this reminder?', 'It is removed on every synced device.', 'Delete reminder', function () {
          deleteRecord(existing);
          render();
          toast('Reminder deleted');
        });
      } : null
    });
  }

  // ---------- dispatchers ----------

  function openAdd(type) {
    if (type === 'vehicle') openVehicleModal(null);
    else if (type === 'service') openServiceModal(null);
    else if (type === 'expense') openExpenseModal(null);
    else if (type === 'income') openIncomeModal(null);
    else if (type === 'reminder') openReminderModal(null);
  }
  function openEdit(rec) {
    if (!rec) return;
    if (rec.type === 'vehicle') openVehicleModal(rec);
    else if (rec.type === 'service') openServiceModal(rec);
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
    var el = document.getElementById('syncStatus');
    if (!el || !state.syncStatus) return;
    el.textContent = state.syncStatus.text;
    el.className = 'sync-status ' + (state.syncStatus.kind === 'ok' ? 'ok' : state.syncStatus.kind === 'err' ? 'err' : '');
  }

  var syncAgain = false;
  var syncCallback = null;
  var androidSyncTimer = null;
  var androidPollTimer = null;

  function androidPaired() {
    var s = state.doc.settings || {};
    return state.mode === 'android' && !!window.AndroidBridge && !!s.syncHost;
  }

  function androidAutoSync() {
    if (state.mode !== 'android') return;
    if (!androidPollTimer) {
      // While the app is open, look for the Mac every 15s so it catches up as
      // soon as the Mac comes on (and picks up Mac-side edits).
      androidPollTimer = setInterval(function () {
        if (!document.hidden && androidPaired() && !syncInFlight) androidSync(true);
      }, 15000);
    }
    if (androidPaired()) androidSync(true);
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
    if (syncInFlight) { syncAgain = true; return; }
    if (androidSyncTimer) { clearTimeout(androidSyncTimer); androidSyncTimer = null; }
    syncInFlight = true;
    if (!silent) setSyncStatus('Syncing…', '');
    var host = s.syncHost;
    var port = Number(s.syncPort) || 47800;
    var code = s.syncCode || '';
    var payload = JSON.stringify(state.doc.records);
    var done = function (result) { finishAndroidSync(result, silent); };
    if (typeof window.AndroidBridge.syncAsync === 'function') {
      syncCallback = done;
      try {
        window.AndroidBridge.syncAsync(host, port, code, payload);
      } catch (e) {
        syncCallback = null;
        done({ ok: false, error: 'bridge_error' });
      }
      return;
    }
    setTimeout(function () {
      var result = null;
      try {
        result = JSON.parse(window.AndroidBridge.sync(host, port, code, payload));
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
      if (silent && err !== 'wrong_pair_code' && err !== 'rate_limited') {
        setSyncStatus('Saved on this phone — waiting for your Mac.', '');
      } else {
        var msg = syncErrorText(err);
        setSyncStatus(msg, 'err');
        if (!silent) toast(msg);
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
      var s = state.doc.settings;
      s.syncHost = p.host;
      s.syncPort = p.port;
      s.syncCode = String(res.code || '');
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
    setSyncStatus('Take a photo of the QR code in Glovesky on your Mac\u2026', '');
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
    var s = state.doc.settings;
    s.syncHost = host;
    s.syncPort = port;
    s.syncCode = code;
    saveDocLocal();
    state.discovery = { status: 'idle', hubs: [], error: '' };
    setSyncStatus('Pairing with your Mac\u2026', '');
    if (state.view === 'garage') render(); else updateDiscoverDom();
    androidSync(false);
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
      if (err === 'no_permission') setSyncStatus('Allow storage access to save the QR photo, or use Find my Mac.', 'err');
      else if (err === 'no_camera') setSyncStatus('No camera app found. Use Find my Mac instead.', 'err');
      else setSyncStatus('Could not read a QR code. Try again or use Find my Mac.', 'err');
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
    if (!document.hidden && androidPaired() && !syncInFlight) androidSync(true);
  });
  window.addEventListener('resize', function () {
    if (document.querySelector('[data-line-stops]')) layoutServiceLine();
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
  });
  window.__gloveskyOnResume = function () {
    if (androidPaired() && !syncInFlight) androidSync(true);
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
      if (rec) openEdit(rec); else render();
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
    if (act === 'close-modal') { e.preventDefault(); closeModal(); return; }
    if (act === 'modal-delete') { e.preventDefault(); if (modalHandlers.onDelete) modalHandlers.onDelete(); return; }
    if (act === 'costs-tab') {
      state.costsTab = el.getAttribute('data-tab') === 'income' ? 'income' : 'costs';
      render();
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
    if (act === 'export') { e.preventDefault(); exportBackup(); return; }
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
    if (top.parentNode) top.parentNode.removeChild(top);
    if (!document.querySelectorAll('#modalRoot .modal-backdrop').length) closeModal();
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

  load();
})();

