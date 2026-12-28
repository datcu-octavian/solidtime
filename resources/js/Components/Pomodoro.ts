type Choice = { id: string; name: string };
type Entry = { start: number; end: number; project: string; task: string; billable: boolean };
type Bridge = {
    key: string;
    label?: (value: string) => void;
    projects: () => Choice[];
    tasks: () => (Choice & { project_id: string | null })[];
    busy: () => boolean;
    record: (entry: Entry) => Promise<void>;
};

export function mountPomodoro(host: HTMLElement, bridge: Bridge) {
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
<style>
*{box-sizing:border-box}
button,select,input{font:inherit;color:inherit;cursor:pointer}
button{border:0;background:transparent;border-radius:12px;padding:0 12px;min-height:42px}
button:hover{background:#8998b426}
#launch{width:100%;text-align:left;font:500 14px system-ui;display:flex;align-items:center;gap:9px}
dialog{color-scheme:dark;position:fixed;inset:0;margin:auto;width:min(94vw,900px);max-width:100%;max-height:96dvh;padding:0;border:1px solid #303844;border-radius:24px;color:#f5f6fa;background:#111720;font:15px system-ui;box-shadow:0 24px 80px #0005}
dialog::backdrop{background:#050a12ad}
dialog:fullscreen,dialog.wide{width:100vw;height:100dvh;max-height:100dvh;border:0;border-radius:0}
.shell{min-height:inherit;height:100%;display:flex;flex-direction:column;padding:clamp(10px,2.4vmin,30px);gap:12px;--accent:#77e4c2}
header,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:5px}
header{color:#c3ccd9;font-size:14px}
b{color:#f5f6fa;display:flex;align-items:center;gap:8px}
svg{width:20px;height:20px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
main{flex:1;display:grid;align-content:center;justify-items:center;align-items:center;gap:24px;padding:16px 0}
#dial{width:min(72vw,43dvh,370px);aspect-ratio:1;border-radius:50%;background:conic-gradient(var(--accent) var(--progress),#2c3543 0);padding:6px;box-shadow:0 0 64px #73efc40b;container-type:inline-size}
.face{height:100%;border-radius:50%;background:#111720;display:grid;place-content:center;text-align:center;gap:3cqw}
#phase{color:var(--accent);font-size:clamp(11px,5cqw,22px);font-weight:600;letter-spacing:.13em;text-transform:uppercase}
#clock{font:500 25cqw/1 system-ui;font-variant-numeric:tabular-nums;letter-spacing:-.055em}
#steps{display:flex;justify-content:center;gap:7px;margin-top:3cqw}
i{border-radius:50%;width:9px;height:9px;background:#374353}
i.on{background:var(--accent)}
section{width:min(100%,360px);min-width:0;display:grid;gap:14px;text-align:center}
select,input[type=number]{background:#1b2330;border:1px solid #364153;border-radius:10px;padding:10px;width:100%;min-width:0}
select:disabled{opacity:.7}
#go{background:var(--accent);color:#08241f;font-weight:650;min-height:50px;flex:1;font-size:17px;border-radius:28px}
#go:hover{filter:brightness(1.1)}
#actions button:not(#go){background:#222c39;border-radius:50%;height:48px;width:48px}
#actions{gap:12px}
footer,#next,label,summary{font-size:14px;color:#aab8ca}
footer{justify-content:center;flex-wrap:wrap}
#notice{color:#ffcb90;text-align:center;font-size:14px}
#notice:empty,[hidden]{display:none}
details{margin:auto;width:min(100%,480px);padding:12px 0}
summary{cursor:pointer;text-align:center}
label{display:block;margin:10px 0}
#stats{white-space:pre-line;overflow-wrap:anywhere;line-height:1.7}
@media(orientation:landscape) and (min-width:500px){
main{grid-template-columns:1.15fr 1fr;gap:3vw;padding:4px 2vw}
#dial{width:min(39vw,64dvh,388px)}
dialog:is(:fullscreen,.wide) #dial{width:min(44vw,calc(100dvh - 106px),70dvh)}
dialog:is(:fullscreen,.wide) main{padding-inline:5vw}
}
@media(max-height:500px){
footer{display:none}details{padding:4px 0}.shell{gap:3px;padding:5px 12px}section{gap:7px}footer,#next{font-size:12px}
select{padding:7px}#go{min-height:42px}#actions button:not(#go){height:42px;width:42px;padding:0}
}
@media(pointer:coarse){
footer{display:none}
dialog{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border:0;border-radius:0}
header button{min-width:44px;min-height:44px}
.shell{padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right))}
}
@media(max-width:420px){header button{padding:0 7px}header b{font-size:13px}.word{display:none}}
</style>
<button id="launch"><svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m0 8 3-4m3-2 2-2"/></svg><span>Pomodoro</span></button>
<dialog aria-label="Pomodoro timer"><div class="shell">
<header><b>Pomodoro</b><div class="row">
<button id="land" title="Landscape" aria-label="Landscape"><svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M18 10v4"/></svg></button>
<button id="full" title="Full screen" aria-label="Full screen"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg> <span class="word">Full screen</span></button>
<button id="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14m0-14L5 19"/></svg></button></div></header>
<main>
<div id="dial"><div class="face"><div id="phase" aria-live="polite"></div><div id="clock" role="timer"></div><div id="steps"></div></div></div>
<section>
<div id="next"></div>
<select id="project" aria-label="Project"></select>
<select id="task" aria-label="Task"></select>
<div class="row" id="actions">
<button id="reset" title="Reset" aria-label="Reset"><svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button>
<button id="go" autofocus>Start focus</button>
<button id="skip" title="Skip" aria-label="Skip"><svg viewBox="0 0 24 24"><path d="M5 5l11 7-11 7zM19 5v14"/></svg></button>
</div>
<div id="today"></div>
</section></main>
<div id="notice" role="status"></div>
<div id="pending" hidden><span></span><button id="retry">Retry</button><button id="dismiss">Already saved</button></div>
<details><summary>Settings &amp; history</summary>
<div class="row"><label>Focus<input type="number" id="focus"></label><label>Short break<input type="number" id="short"></label><label>Long break<input type="number" id="long"></label></div>
<small>Minutes per interval (1–180). Changes apply to unstarted intervals.</small>
<label><input type="checkbox" id="bill"> Billable focus time</label>
<label><input type="checkbox" id="sound"> Chime when done</label>
<label><input type="checkbox" id="notify"> Desktop notifications</label>
<div id="stats"></div></details>
<footer>Space to pause or resume · F for full screen</footer>
</div></dialog>`;
    const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
        root.querySelector<T>(selector)!;
    const field = (name: string) => el<HTMLInputElement>('#' + name);
    const dialog = el<HTMLDialogElement>('dialog');
    const project = el<HTMLSelectElement>('#project');
    const task = el<HTMLSelectElement>('#task');
    const message = (text: string) => {
        el('#notice').textContent = text;
    };
    const key = 'pomodoro.v1.' + bridge.key;
    const initial = {
        minutes: [25, 5, 15],
        phase: 0,
        count: 0,
        left: 1500000,
        start: 0,
        paused: false,
        project: '',
        task: '',
        bill: false,
        sound: true,
        notify: false,
        queue: [] as Entry[],
        history: [] as { day: string; project: string }[],
    };
    function read(): typeof initial {
        try {
            return JSON.parse(localStorage.getItem(key) || 'null') || structuredClone(initial);
        } catch {
            return structuredClone(initial);
        }
    }
    let state = read();
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch {
            message('Storage unavailable. Keep this page open.');
        }
    }
    const duration = () => state.minutes[state.phase]! * 60000;
    const day = (t: number) => new Date(t).toLocaleDateString('sv-SE');
    const names = ['Focus', 'Short break', 'Long break'];
    let audio: AudioContext | undefined;
    let disposed = false;
    function alertDone() {
        const title = names[state.phase] + ' complete';
        if (state.notify && window.Notification?.permission === 'granted') {
            try {
                new Notification(title, { tag: key });
            } catch {
                message(title);
            }
        }
        if (state.sound && audio?.state === 'running') {
            const tone = audio.createOscillator(),
                gain = audio.createGain();
            tone.frequency.value = 660;
            gain.gain.value = 0.12;
            gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.85);
            tone.connect(gain).connect(audio.destination);
            tone.start();
            tone.stop(audio.currentTime + 0.9);
        }
    }
    function options(select: HTMLSelectElement, items: Choice[], empty: string, value: string) {
        select.replaceChildren(
            new Option(empty, ''),
            ...items.map((x) => new Option(x.name, x.id)),
        );
        if (value && !items.some((x) => x.id === value))
            select.add(new Option('Unavailable selection', value));
        select.value = value;
    }
    function refresh() {
        options(project, bridge.projects(), 'No project', state.project);
        options(
            task,
            bridge.tasks().filter((x) => x.project_id === state.project),
            'No task',
            state.task,
        );
        task.hidden = !state.project;
        for (const id of ['bill', 'sound', 'notify'] as const) field(id).checked = state[id];
        ['focus', 'short', 'long'].forEach((id, i) => {
            const input = field(id);
            input.min = '1';
            input.max = '180';
            input.value = String(state.minutes[i]);
            input.onchange = () => {
                if (
                    !(i === state.phase && (state.start || state.paused)) &&
                    input.checkValidity() &&
                    input.value
                )
                    state.minutes[i] = input.valueAsNumber;
                input.value = String(state.minutes[i]);
                if ((state.start || state.paused) && i === state.phase) {
                    message('Pause and reset this interval before changing its duration.');
                } else if (!state.start && !state.paused) state.left = duration();
                save();
                paint();
            };
        });
        const totals = new Map<string, number>();
        for (const item of state.history) {
            const name =
                bridge.projects().find((x) => x.id === item.project)?.name ||
                (item.project ? 'Unavailable project' : 'No project');
            const label = item.day + ' · ' + name;
            totals.set(label, (totals.get(label) || 0) + 1);
        }
        el('#stats').textContent =
            [...totals]
                .reverse()
                .map(([label, n]) => label + ' — ' + n)
                .join('\n') || 'No completed sessions on this device yet.';
        paint();
    }
    let writing = false;
    async function flush() {
        if (writing || !state.queue.length) return;
        writing = true;
        paint();
        try {
            while (!disposed && state.queue.length) {
                const entry = state.queue[0]!;
                await bridge.record(entry);
                state = read();
                if (state.queue[0]?.start === entry.start) state.queue.shift();
                save();
            }
        } catch {
            message('Could not confirm the save. Check Solidtime before retrying.');
        } finally {
            writing = false;
            paint();
        }
    }
    function stop(end: number) {
        if (!state.start) return;
        const elapsed = Math.max(0, Math.min(state.left, end - state.start));
        if (!state.phase && elapsed >= 1000) {
            state.queue.push({
                start: state.start,
                end: state.start + elapsed,
                project: state.project,
                task: state.task,
                billable: state.bill,
            });
        }
        state.left -= elapsed;
        state.start = 0;
        state.paused = true;
    }
    function change(action: string) {
        if (disposed) return;
        state = read();
        const now = Date.now();
        const queued = state.queue.length;
        const expired = state.start && now >= state.start + state.left;
        if (expired) {
            const end = state.start + state.left;
            stop(end);
            alertDone();
            if (!state.phase) {
                state.count = (state.count + 1) % 4;
                state.history.push({ day: day(end), project: state.project });
            }
            state.phase = state.phase ? 0 : state.count ? 1 : 2;
        } else if (action === 'tick') {
            refresh();
            return;
        } else if (action === 'go') {
            if (state.start) stop(now);
            else {
                if (!state.phase && bridge.busy()) {
                    message('Stop your running Solidtime timer first.');
                    return;
                }
                state.start = now;
                message('');
            }
        } else {
            stop(now);
            if (action === 'skip') state.phase = state.phase ? 0 : 1;
        }
        if (expired || action === 'skip' || action === 'reset') {
            state.left = duration();
            state.paused = false;
        }
        save();
        refresh();
        if (!writing && !queued && state.queue.length) void flush();
    }
    function paint() {
        const remaining = Math.max(
            0,
            state.left - (state.start ? Math.max(0, Date.now() - state.start) : 0),
        );
        const seconds = Math.ceil(remaining / 1000);
        const time =
            String(Math.floor(seconds / 60)).padStart(2, '0') +
            ':' +
            String(seconds % 60).padStart(2, '0');
        el('#launch span').textContent =
            state.start || state.paused
                ? names[state.phase] + ' · ' + time
                : 'Pomodoro' + (state.queue.length ? ' · Unsaved' : '');
        bridge.label?.(el('#launch span').textContent || 'Pomodoro');
        syncWake();
        el('#clock').textContent = time;
        el('#clock').style.fontSize = seconds >= 6000 ? '22cqw' : '25cqw';
        el('#phase').textContent = names[state.phase]!;
        el('.shell').style.setProperty('--accent', state.phase ? '#aabaff' : '#77e4c2');
        el('#dial').style.setProperty(
            '--progress',
            Math.min(100, (100 * remaining) / duration()) + '%',
        );
        el('#go').textContent = state.start
            ? 'Pause'
            : state.paused
              ? 'Resume'
              : state.phase
                ? 'Start break'
                : 'Start focus';
        el('#next').textContent = state.phase
            ? 'Next · Focus · ' + state.minutes[0] + ' min'
            : 'Session ' +
              (state.count + 1) +
              ' of 4 · Next ' +
              state.minutes[state.count === 3 ? 2 : 1] +
              ' min break';
        const completed = state.phase === 2 ? 4 : state.count;
        if (el('#steps').dataset.n !== String(completed)) {
            el('#steps').dataset.n = String(completed);
            el('#steps').innerHTML =
                '<i class="on"></i>'.repeat(completed) + '<i></i>'.repeat(4 - completed);
        }
        project.disabled = task.disabled = field('bill').disabled = !!state.start || state.paused;
        el('#today').textContent =
            state.history.filter((x) => x.day === day(Date.now())).length + ' completed today';
        el('#pending').hidden = !state.queue.length;
        el('#retry').hidden = el('#dismiss').hidden = writing;
        const first = state.queue[0];
        if (first)
            el('#pending span').textContent = writing
                ? 'Saving…'
                : state.queue.length +
                  ' unsaved · ' +
                  new Date(first.start).toLocaleString() +
                  ' – ' +
                  new Date(first.end).toLocaleTimeString();
    }
    function run(action: string) {
        if (navigator.locks) void navigator.locks.request(key, () => change(action));
        else change(action);
    }
    function tick() {
        if (state.start && Date.now() >= state.start + state.left) run('tick');
        else if (state.start) paint();
    }
    function go() {
        if (state.sound && window.AudioContext) {
            audio ??= new AudioContext();
            void audio.resume();
        }
        run('go');
    }
    project.onchange = () => {
        state.project = project.value;
        state.task = '';
        save();
        refresh();
    };
    task.onchange = () => {
        state.task = task.value;
        save();
    };
    for (const id of ['bill', 'sound', 'notify'] as const)
        field(id).onchange = async () => {
            const checked = field(id).checked;
            if (id === 'notify' && checked) {
                try {
                    if ((await Notification.requestPermission()) !== 'granted') throw Error();
                } catch {
                    field(id).checked = false;
                    message('Notifications unavailable or blocked.');
                    return;
                }
            }
            state[id] = checked;
            save();
        };
    el('#retry').onclick = () => {
        message('');
        void flush();
    };
    el('#dismiss').onclick = () => {
        if (
            confirm(
                'Remove the oldest local entry from the queue? This will not save it to Solidtime.',
            )
        ) {
            state.queue.shift();
            save();
            paint();
        }
    };
    let native = false;
    const full = () => dialog.classList.contains('wide');
    function syncFull() {
        const label = full() ? 'Exit full screen' : 'Full screen';
        el('#full').setAttribute('aria-label', label);
        el('#full').title = el('#full .word').textContent = label;
    }
    let locked = false;
    function unlock() {
        if (locked) screen.orientation?.unlock();
        locked = false;
    }
    function fullscreenChanged() {
        if (native && !document.fullscreenElement) {
            native = false;
            unlock();
            dialog.classList.remove('wide');
        }
        syncFull();
    }
    async function toggleFull() {
        if (full()) {
            unlock();
            if (native && document.fullscreenElement) await document.exitFullscreen();
            dialog.classList.remove('wide');
        } else {
            dialog.classList.add('wide');
            if (!document.fullscreenElement) {
                try {
                    await document.documentElement.requestFullscreen();
                    native = true;
                    // Reopen above the browser's new fullscreen layer.
                    if (dialog.open) {
                        dialog.close();
                        dialog.showModal();
                    } else await document.exitFullscreen();
                } catch {
                    /* The viewport-sized dialog remains available. */
                }
            }
        }
        syncFull();
    }
    el('#land').onclick = async () => {
        if (locked) {
            unlock();
            message('Automatic rotation enabled.');
            return;
        }
        if (!full()) await toggleFull();
        try {
            const orientation = screen.orientation as ScreenOrientation & {
                lock: (mode: string) => Promise<void>;
            };
            await orientation.lock('landscape');
            locked = true;
            message('');
        } catch {
            message(
                matchMedia('(orientation: landscape)').matches
                    ? 'Landscape layout active.'
                    : 'Rotate your device to landscape. Enable auto-rotate if needed.',
            );
        }
    };
    el('#full').onclick = toggleFull;
    let wake: WakeLockSentinel | undefined;
    let requesting = false;
    let wakeDenied = false;
    function shouldStayAwake() {
        return !disposed && dialog.open && !!state.start && !document.hidden;
    }
    function syncWake() {
        if (!shouldStayAwake()) {
            wakeDenied = false;
            if (wake) void wake.release().catch(() => {});
            wake = undefined;
        } else if (navigator.wakeLock && !wakeDenied && !requesting && !wake) {
            requesting = true;
            navigator.wakeLock
                .request('screen')
                .then((lock) => {
                    if (shouldStayAwake()) wake = lock;
                    else void lock.release().catch(() => {});
                })
                .catch(() => {
                    wakeDenied = true;
                })
                .finally(() => {
                    requesting = false;
                });
        }
    }
    function openTimer() {
        refresh();
        dialog.showModal();
        syncWake();
    }
    if (bridge.label) el('#launch').style.display = 'none';
    el('#launch').onclick = openTimer;
    el('#close').onclick = () => dialog.close();
    dialog.onclose = () => {
        if (dialog.open) return;
        syncWake();
        if (native && document.fullscreenElement) void document.exitFullscreen();
        unlock();
        dialog.classList.remove('wide');
        syncFull();
    };
    el('#go').onclick = go;
    el('#skip').onclick = () => run('skip');
    el('#reset').onclick = () => run('reset');
    dialog.onkeydown = (e) => {
        e.stopPropagation();
        if (
            e.repeat ||
            e.ctrlKey ||
            e.altKey ||
            e.metaKey ||
            (e.target as Element).matches('input,select,summary')
        )
            return;
        if (e.code === 'Space') {
            e.preventDefault();
            go();
        }
        if (e.key.toLowerCase() === 'f') {
            e.preventDefault();
            void toggleFull();
        }
    };
    function storage(e: StorageEvent) {
        if (e.key === key) {
            state = read();
            refresh();
        }
    }
    window.addEventListener('storage', storage);
    document.addEventListener('fullscreenchange', fullscreenChanged);
    document.addEventListener('visibilitychange', tick);
    document.addEventListener('visibilitychange', syncWake);
    const interval = setInterval(tick, 250);
    refresh();
    tick();
    return {
        refresh,
        openTimer,
        destroy() {
            disposed = true;
            document.removeEventListener('visibilitychange', syncWake);
            syncWake();
            clearInterval(interval);
            dialog.close();
            unlock();
            void audio?.close();
            window.removeEventListener('storage', storage);
            document.removeEventListener('fullscreenchange', fullscreenChanged);
            document.removeEventListener('visibilitychange', tick);
        },
    };
}
