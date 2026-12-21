import { Coordinates, CalculationMethod, PrayerTimes } from './vendor/adhan.js';
const $ = s => document.querySelector(s);
const defaults = { location: null, method: 'MuslimWorldLeague', translation: true, theme: 'green', contentType: 'quran', fontSize: 100 };
let settings; try { settings = { ...defaults, ...JSON.parse(localStorage.getItem('ayahSettings') || '{}') }; } catch { settings = {...defaults}; }
const themes = ['green', 'blue', 'plum', 'sand'];
if (!themes.includes(settings.theme)) settings.theme = 'green';
document.documentElement.dataset.theme = settings.theme;
settings.fontSize = Math.max(75, Math.min(150, Number(settings.fontSize) || 100));
document.documentElement.style.setProperty('--reading-scale', settings.fontSize / 100);
let pendingLocation = settings.location;
const dialog = $('#settings');
function clock() { const now = new Date(); const zone = settings.location?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone; $('#clock').textContent = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:zone}).format(now); $('#date').textContent = new Intl.DateTimeFormat('ar',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:zone}).format(now); $('#timezone').textContent = zone.replaceAll('_',' '); }
clock(); setInterval(clock, 30000);
let verseLoading = false;
async function verse() { if (verseLoading) return; verseLoading = true; $('#nextVerse').disabled = true; if (settings.contentType !== 'quran') { try { const type = settings.contentType === 'hadith' ? 'hadith' : 'dua'; const response = await fetch(type === 'hadith' ? 'data/hadith-nawawi.json' : 'data/dua-quran.json'); if (!response.ok) throw Error(); const data = await response.json(); const items = type === 'hadith' ? data.hadiths : data; const key = `ayah_${type}_index`; const index = (Number(localStorage.getItem(key)) || 0) % items.length; const item = items[index]; $('#verseArabic').textContent = item.text; $('#verseEnglish').textContent = ''; $('#verseEnglish').hidden = true; $('#surah').textContent = type === 'hadith' ? 'الأربعون النووية' : 'دعاء من القرآن'; $('#surahEnglish').textContent = ''; $('#verseNumber').textContent = type === 'hadith' ? `الحديث ${item.hadithnumber}` : item.info; localStorage.setItem(key, (index + 1) % items.length); } catch { $('#verseArabic').textContent = 'تعذّر تحميل المحتوى. حاول مرة أخرى.'; } finally { verseLoading = false; $('#nextVerse').disabled = false; } return; } let sura = Number(localStorage.getItem('sura')) || 1, index = Number(localStorage.getItem('verse')) || 0; try { const response = await fetch(`data/${sura}.json`); if (!response.ok) throw Error(); const data = await response.json(); const item = data.verses[index] || data.verses[0]; $('#verseArabic').textContent = item.text.ar; $('#verseEnglish').textContent = item.text.en; $('#verseEnglish').hidden = !settings.translation; $('#surah').textContent = `سورة ${data.name.ar}`; $('#surahEnglish').textContent = data.name.en; $('#verseNumber').textContent = `الآية ${item.number}`; index++; if(index >= data.verses.length){ index=0; sura=sura%114+1; } localStorage.setItem('sura',sura); localStorage.setItem('verse',index); } catch { $('#verseArabic').textContent='تعذّر تحميل الآية. حاول مرة أخرى.'; } finally { verseLoading = false; $('#nextVerse').disabled = false; } }
function updateTranslationControl(){ $('#verseEnglish').hidden = settings.contentType !== 'quran' || !settings.translation; const labels = {quran:'الآية التالية', hadith:'الحديث التالي', dua:'الدعاء التالي'}; $('#nextLabel').textContent = labels[settings.contentType] || labels.quran; $('#nextVerse').setAttribute('aria-label', $('#nextLabel').textContent); }
verse(); updateTranslationControl(); $('#nextVerse').addEventListener('click',verse);
function openSettings(){ pendingLocation=settings.location; $('#fontSize').value=settings.fontSize; $('#fontSizeValue').textContent=`${settings.fontSize}٪`; $('#contentType').value=settings.contentType || 'quran'; $('#method').value=settings.method; $('#translationToggle').checked=settings.translation; document.querySelector(`input[name=theme][value=${settings.theme}]`).checked = true; $('#selectedCity').textContent=pendingLocation ? `الموقع المختار: ${pendingLocation.name}` : ''; $('#cityResults').replaceChildren(); dialog.showModal(); }
$('#fontSize').addEventListener('input', event => { $('#fontSizeValue').textContent = `${event.target.value}٪`; });
$('#openSettings').onclick=openSettings; $('#editLocation').onclick=openSettings; $('#chooseCity').onclick=openSettings;
$('#searchCity').onclick=async()=>{ const q=$('#city').value.trim(); if(!q)return; const results=$('#cityResults'); results.textContent='جاري البحث...'; try { const response=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=ar&format=json`); if(!response.ok)throw Error(); const data=await response.json(); results.replaceChildren(); if(!data.results?.length){results.textContent='لم نعثر على المدينة. جرّب اسمًا آخر.';return;} data.results.forEach(place=>{const button=document.createElement('button'); button.textContent=[place.name,place.admin1,place.country].filter(Boolean).join('، '); button.onclick=()=>{pendingLocation={name:button.textContent,latitude:place.latitude,longitude:place.longitude,timezone:place.timezone}; $('#selectedCity').textContent=`الموقع المختار: ${pendingLocation.name}`; results.replaceChildren();}; results.append(button);}); }catch{results.textContent='تعذّر البحث. تحقق من اتصال الإنترنت.';} };
$('#saveSettings').onclick=()=>{const previousType = settings.contentType; settings={fontSize:Number($('#fontSize').value),contentType:$('#contentType').value,location:pendingLocation,method:$('#method').value,translation:$('#translationToggle').checked,theme:document.querySelector('input[name=theme]:checked')?.value || 'green'};document.documentElement.dataset.theme=settings.theme;document.documentElement.style.setProperty('--reading-scale',settings.fontSize / 100);localStorage.setItem('ayahSettings',JSON.stringify(settings)); updateTranslationControl();dialog.close();clock();updateLocation(); if(previousType !== settings.contentType) verse();};
let weatherRequest = 0;
async function updateLocation(){ const loc=settings.location; $('#locationPrompt').hidden = Boolean(loc); $('.dashboard').hidden = !loc; if(!loc)return; $('#locationLabel').textContent=loc.name;$('#weatherLocation').textContent=loc.name; const requestId = ++weatherRequest; $('#temperature').textContent='--°'; $('#weatherDescription').textContent='جاري تحميل الطقس...'; $('#weatherUpdated').textContent='بيانات الطقس من Open-Meteo'; $('.weather-symbol').textContent='☁'; const now=new Date();const dateParts=new Intl.DateTimeFormat('en-CA',{timeZone:loc.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const part=t=>Number(dateParts.find(p=>p.type===t).value);const date=new Date(part('year'),part('month')-1,part('day'));try{const times=new PrayerTimes(new Coordinates(loc.latitude,loc.longitude),date,CalculationMethod[settings.method]());const items=[['الفجر',times.fajr],['الظهر',times.dhuhr],['العصر',times.asr],['المغرب',times.maghrib],['العشاء',times.isha]]; const next=items.find(([,time])=>time>now);$('#prayers').replaceChildren(...items.map(([name,time])=>{const div=document.createElement('div');div.className='prayer-item'+(next?.[0]===name?' next':'');const label=document.createElement('span');label.textContent=name;const value=document.createElement('strong');value.textContent=Number.isNaN(time.getTime())?'--:--':new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:loc.timezone}).format(time);div.append(label,value);return div;}));refreshPrayerHighlight();}catch{$('#prayers').textContent='تعذّر حساب المواقيت لهذا الموقع.'; $('#nextPrayer').hidden=true;} try{const response=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code,is_day&timezone=${encodeURIComponent(loc.timezone)}`);if(!response.ok)throw Error();const data=await response.json(); if (requestId !== weatherRequest) return; $('#temperature').textContent=`${Math.round(data.current.temperature_2m)}°`;$('#weatherUpdated').textContent = 'آخر تحديث ' + new Intl.DateTimeFormat('ar', {hour:'2-digit', minute:'2-digit', timeZone:loc.timezone}).format(new Date()) + ' · Open-Meteo'; const code=data.current.weather_code;$('.weather-symbol').textContent = code===0 ? (data.current.is_day ? '☀' : '☾') : code<=3 ? '☁' : code<=48 ? '≋' : code<=67 ? '☂' : code<=77 ? '❄' : code<=82 ? '☂' : 'ϟ'; $('#weatherDescription').textContent=code===0?'سماء صافية':code<=3?'غائم جزئيًا':code<=48?'ضباب':code<=67?'أمطار':code<=77?'ثلوج':code<=82?'زخات مطر':'عواصف';}catch{if (requestId === weatherRequest) { $('#temperature').textContent='--°'; $('#weatherDescription').textContent='تعذّر تحميل الطقس. تحقق من الاتصال.'; }}}
updateLocation();

// Refresh the schedule as time passes and reload weather periodically.
let lastDay = '';
setInterval(() => { if (!settings.location) return; const day = new Intl.DateTimeFormat('en-CA', {timeZone: settings.location.timezone, year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date()); if (day !== lastDay) { lastDay = day; updateLocation(); } else { refreshPrayerHighlight(); } }, 30000);
function refreshPrayerHighlight() {
  const loc = settings.location;
  if (!loc) return;
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: loc.timezone, year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(now);
  const part = type => Number(parts.find(p => p.type === type).value);
  const date = new Date(part('year'), part('month') - 1, part('day'));
  try {
    const calculate = day => new PrayerTimes(new Coordinates(loc.latitude, loc.longitude), day, CalculationMethod[settings.method]());
    const times = calculate(date);
    const names = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
    const values = [times.fajr, times.dhuhr, times.asr, times.maghrib, times.isha];
    const index = values.findIndex(time => Number.isFinite(time.getTime()) && time > now);
    let target = values[index];
    let name = names[index];
    let tomorrow = false;
    if (index === -1) {
      const nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
      target = calculate(nextDate).fajr;
      name = names[0];
      tomorrow = true;
    }
    document.querySelectorAll('.prayer-item').forEach((item, i) => item.classList.toggle('next', i === index));
    const label = $('#nextPrayer');
    if (!target || !Number.isFinite(target.getTime()) || target <= now) { label.hidden = true; return; }
    const minutes = Math.ceil((target - now) / 60000);
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    const duration = hours ? `${hours} س ${remaining} د` : `${minutes} د`;
    label.textContent = `الصلاة القادمة: ${name}${tomorrow ? ' غدًا' : ''} · بعد ${duration}`;
    label.hidden = false;
  } catch { $('#nextPrayer').hidden = true; }
}

setInterval(() => { if (settings.location) updateLocation(); }, 30 * 60 * 1000);

