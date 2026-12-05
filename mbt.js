// ### DEMARRAGE// Initialisation du moteur GNU
// Configuration initiale du moteur
// Resize UI
// Alert at Launch
// Session tracking

// ### INTERFACE
// Alertes
// Checker Play Or Cube
// Mode de jeu CheckerPlay
// Mode de jeu Cube
// Modals
// Hints
// Game List
// + - About

// ### SETTINGS
// Player Level
// Theme
// Plies
// Orientation
// Checker Color
// Hint détaillée Checkerplay
// Hint détaillée Cube
// Taille Police Clavier
// Masquer Clavier
// Masquer Classification
// Back / Nack
// fleches des hints
// mode de deplacement des pions
// Guess the pip
// Guess the win%

// ### INPUTS
// Clavier virtuel
// Clavier physique

// ### SHARING
// Capture CheckerPlay and Cube
// Share Position ID and Match ID
// Report

// ### STATISTICS
// Statistiques
// ER Grade

// ### SIMULATION
// Dés CheckerPlay
// Hints CheckerPlay
// Simulation CheckerPlay
// Hint Cube
// Simulation Cube
// Simulation CP & Cube

// ### CUSTOM POSITION

// ### SUBMIT
// Submit CheckerPlay
// Classification CheckerPlay
// Classification Cube
// Submit Cube

// ### BLUNDERS

// ### MY POSITIONS

// ### DAILY CHECK IN

// ### PREV/NEXT

// ###############


// ###############
// ### DEMARRAGE ###
// ###############

// **********************************************
// Initialisation du moteur GNU
// **********************************************
function arrayToHeap(typedArray) {
    let numBytes = typedArray.length * typedArray.BYTES_PER_ELEMENT;
    let ptr = Module._malloc(numBytes);
    let heapBytes = Module.HEAPU8.subarray(ptr, ptr + numBytes);
    heapBytes.set(typedArray);
    return heapBytes;
}

function makeCommandBuffer() {
    let rawBuffer = new ArrayBuffer(1000);
    let heapView = new Uint8Array(rawBuffer);
    return arrayToHeap(heapView).byteOffset;
}

function fillCommandBuffer(buffer, str) {
    for (let i = 0; i < str.length; i++) {
        Module.setValue(buffer + i, str.charCodeAt(i), "i8");
    }
    Module.setValue(buffer + str.length, 0, "i8");
}
let commandBufferInititalized = false;
let commandBuffer;
let lastCommandOutput = "";
let isProcessingCommand = false;
let lastLogLine = "";
let lastTurnMBT = 0;
let lastBoard = "";
let resignationOfferPending = false;
let resignationValue = 0;
let lastMatchLengthMBT, lastMyScoreMBT, lastOpponentScoreMBT, lastDice1MBT, lastDice2MBT,
    lastCubeValueMBT, lastIMayDoubleMBT, lastOpponentMayDoubleMBT, lastWasDoubledMBT, lastMyPiecesOffMBT, lastOpponentPiecesOffMBT, lastCrawfordMBT;
let inputBuffer = "";
let inputBufferPointer = 0;

function gnubgCommand(command) {
    if (!commandBufferInititalized) {
        commandBuffer = makeCommandBuffer();
        commandBufferInititalized = true;
    }
    if (command.startsWith("b/") || command.startsWith("bar/") || ["1", "2", "3", "4", "5", "6", "7", "8", "9"].includes(command.substring(0, 1))) {
        command = "move " + command;
    }
    fillCommandBuffer(commandBuffer, command);
    writeLog("=> " + command);
    Module._run_command(commandBuffer);
    window.setTimeout(doNextTurn, 0);
}

function writeLog(str) {
    if (str.startsWith("falling back to ArrayBuffer instantiation") || str.startsWith("wasm streaming compile failed") || str.startsWith("file packager has copied file data into memory")) {} else {
        if (str.startsWith("board:") || str.includes("offers to resign")) {
            updateBoard(str);
            window.setTimeout(doNextTurn, 1000);
        }
        if (!str.startsWith("board:")) {
            lastCommandOutput += str + '\n';
            lastLogLine = str;
            let gnubg_log = document.getElementById("gnubg_log");
            gnubg_log.textContent += str;
            gnubg_log.textContent += '\n';
            gnubg_log.scrollTop = gnubg_log.scrollHeight;
        }
    }
}

function doNextTurn() {
    Module._doNextTurn();
}

let suppressBoardRedraw = false;

function updateBoard(rawBoard) {
    if (resignationOfferPending) {
        resignationOfferPending = false;
        resignationValue = 0;
        return;
    }
    let resignationOffered = false;
    if (rawBoard.includes("offers to resign")) {
        resignationOffered = true;
        resignationOfferPending = true;
        if (rawBoard.endsWith("a single game.")) {
            resignationValue = 1;
        } else if (rawBoard.endsWith("a gammon.")) {
            resignationValue = 2;
        } else if (rawBoard.endsWith("a backgammon.")) {
            resignationValue = 3;
        } else {}
        rawBoard = lastBoard;
    }
    let rawBoardSplit = rawBoard.split(":");
    let myName = rawBoardSplit[1];
    let opponentName = rawBoardSplit[2];
    let boardString = rawBoardSplit.slice(6, 6 + 26);
    let board = boardString.map(function(x) {
        return parseInt(x);
    });
    syncBoardFromGNU(board);
    let matchLength = parseInt(rawBoardSplit[3]);
    let myScore = parseInt(rawBoardSplit[4]);
    let opponentScore = parseInt(rawBoardSplit[5]);
    let turn = parseInt(rawBoardSplit[32]);
    let dice1 = parseInt(rawBoardSplit[33]);
    let dice2 = parseInt(rawBoardSplit[34]);
    let cubeValue = parseInt(rawBoardSplit[37]);
    let iMayDouble = parseInt(rawBoardSplit[38]);
    let opponentMayDouble = parseInt(rawBoardSplit[39]);
    let wasDoubled = parseInt(rawBoardSplit[40]);
    let myPiecesOff = parseInt(rawBoardSplit[45]);
    let opponentPiecesOff = parseInt(rawBoardSplit[46]);
    let crawford = parseInt(rawBoardSplit[51]);
    if (dice1 > 0 && turn != lastTurnMBT) {
        let name = (turn == 1) ? myName : opponentName;
        writeLog(name + " rolls " + dice1 + " " + dice2);
        lastTurnMBT = turn;
    }
    lastMatchLengthMBT = matchLength;
    lastMyScoreMBT = myScore;
    lastOpponentScoreMBT = opponentScore;
    lastTurnMBT = turn;
    lastDice1MBT = dice1;
    lastDice2MBT = dice2;
    lastCubeValueMBT = cubeValue;
    lastIMayDoubleMBT = iMayDouble;
    lastOpponentMayDoubleMBT = opponentMayDouble;
    lastWasDoubledMBT = wasDoubled;
    lastMyPiecesOffMBT = myPiecesOff;
    lastOpponentPiecesOffMBT = opponentPiecesOff;
    lastCrawfordMBT = crawford;
    if (suppressBoardRedraw) {
        lastBoard = rawBoard;
        return;
    }
    drawBoard(false,
        isPreviewMode ? previewBoard : baseBoard,
        matchLength,
        myScore,
        opponentScore,
        turn,
        dice1,
        dice2,
        cubeValue,
        iMayDouble,
        opponentMayDouble,
        wasDoubled,
        myPiecesOff,
        opponentPiecesOff,
        crawford,
        resignationOffered,
        resignationValue);
    lastBoard = rawBoard;
}
const fakeDownload = document.createElement('a');
fakeDownload.style.display = 'none';
const fakeUpload = document.createElement('input');
fakeUpload.type = 'file';
fakeUpload.multiple = true;
fakeUpload.style.display = 'none';
fakeUpload.addEventListener("change", function() {
    for (let i = 0; i < this.files.length; i++) {
        const file = this.files.item(i);
        const fileReader = new FileReader();
        fileReader.onload = function(e) {
            const arrayBuffer = e.target.result;
            const data = new Uint8Array(arrayBuffer);
            FS.writeFile(file.name, data);
            writeLog('Successfully uploaded ' + file.name);
        }
        fileReader.onerror = function() {
            writeLog('Could not upload ' + file.name);
        }
        fileReader.readAsArrayBuffer(file);
    }
    document.body.removeChild(this);
}, false);
window.Module = window.Module || {};
Object.assign(Module, {
    preRun: [
        function() {
            FS.init(function stdin() {
                if (inputBuffer == "") {
                    inputBuffer = window.prompt(lastLogLine);
                    inputBuffer += '\n';
                    inputBufferPointer = 1;
                    return inputBuffer.charCodeAt(0);
                } else {
                    if (inputBufferPointer < inputBuffer.length) {
                        let code = inputBuffer.charCodeAt(inputBufferPointer);
                        ++inputBufferPointer;
                        return code;
                    } else {
                        inputBuffer = "";
                        return null;
                    }
                }
            });
        }
    ],
    print: writeLog,
    printErr: writeLog,
    onRuntimeInitialized: function() {
        Module._start();
        initialSetup();
    }
});

// ********************************
// Configuration initiale du moteur
// ********************************
window.gnuReady = false;
const SequenceTime = 0;
let SequenceTimeMove = 0;
let alertSlowShown = false;
async function sequenceCommand(command, delay) {
    lastCommandOutput = "";
    isProcessingCommand = true;
    await new Promise(resolve => setTimeout(resolve, 1));
    gnubgCommand(command);
    if (lastCommandOutput === "") {
        let safetyTimeout = 0;
        while (lastCommandOutput === "" && safetyTimeout < 600) {
            await new Promise(resolve => setTimeout(resolve, 1));
            safetyTimeout++;
        }
    }
    const finalDelay = (delay > 0) ? delay : 1;
    await new Promise(resolve => setTimeout(resolve, finalDelay));
    isProcessingCommand = false;
}
async function requestPersistentStorage() {
    try {
        if (navigator.storage && navigator.storage.persist) {
            const isPersisted = await navigator.storage.persisted();
            if (!isPersisted) {
                await navigator.storage.persist();
            }
        }
    } catch (e) {}
}
async function initialSetup() {
    await sequenceCommand("set confirm new off", SequenceTimeMove);
    await sequenceCommand("set confirm default yes", SequenceTimeMove);
    await sequenceCommand("set jacoby off", SequenceTimeMove);
    await sequenceCommand("set display off", SequenceTimeMove);
    await sequenceCommand("set delay 50", SequenceTimeMove);
    await sequenceCommand("set cube use off", SequenceTimeMove);
    await sequenceCommand("set player gnubg human", SequenceTimeMove);
    await sequenceCommand("set player somebody human", SequenceTimeMove);
    await sequenceCommand("new session", SequenceTimeMove);
    if (backnackmode) {
        await sequenceCommand("set variation nackgammon", SequenceTimeMove);
        await sequenceCommand("new session", SequenceTimeMove);
    }
    window.gnuReady = true;
    IsItCube = 0;
    document.getElementById('gnubg_log').innerHTML = "";
    document.getElementById('loaderTuto').style.display = "none";
    document.getElementById('run_tuto').style.display = "block";
    requestPersistentStorage();
}

// *********
// Resize UI
// *********
function resizeAppContainer() {
    const DESIGN_WIDTH = 600;
    const DESIGN_HEIGHT = 965;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const container = document.getElementById('app-container');
    const htmlElement = document.documentElement;
    if (!container) {
        return;
    }
    const proportionalHeightRequired = viewportWidth * (DESIGN_HEIGHT / DESIGN_WIDTH);
    const isLandscape = viewportWidth > viewportHeight;
    const heightWillOverflow = proportionalHeightRequired > viewportHeight;
    const shouldScale = heightWillOverflow || isLandscape;
    htmlElement.style.overflow = 'hidden';
    const SAFETY_MARGIN = 4;
    const adjustedViewportHeight = viewportHeight - SAFETY_MARGIN;
    const scaleFactorWidth = viewportWidth / DESIGN_WIDTH;
    const scaleFactorHeight = adjustedViewportHeight / DESIGN_HEIGHT;
    let finalScaleFactor = Math.min(scaleFactorWidth, scaleFactorHeight);
    if (finalScaleFactor > 1.0) {
        finalScaleFactor = 1.0;
    }
    const fitScale = shouldScale ? finalScaleFactor : 1;
    const scale = fitScale * userZoom;
    container.style.width = DESIGN_WIDTH + 'px';
    if (scale === 1 && !shouldScale) {
        htmlElement.style.overflow = 'auto';
        container.style.transform = 'none';
        container.style.margin = 'auto';
        return;
    }
    // When zoomed in past the window size, let the page scroll.
    const scaledWidth = DESIGN_WIDTH * scale;
    const scaledHeight = container.offsetHeight * scale;
    if (!shouldScale || (userZoom > 1 && (scaledWidth > viewportWidth || scaledHeight > viewportHeight))) {
        htmlElement.style.overflow = 'auto';
    }
    // Scale from the top-left corner and shift so the page stays centered,
    // but never past the left edge (overflow to the left can't be scrolled to).
    const layoutLeft = Math.max(0, (viewportWidth - DESIGN_WIDTH) / 2);
    const visualLeft = Math.max(0, (viewportWidth - scaledWidth) / 2);
    container.style.transformOrigin = 'top left';
    container.style.transform = `translateX(${visualLeft - layoutLeft}px) scale(${scale})`;
}
document.addEventListener('DOMContentLoaded', resizeAppContainer);
window.addEventListener('resize', resizeAppContainer);

// ****
// Zoom
// ****
// The page scales itself to fit the window, which cancels out the browser's
// own zoom. So Ctrl/Cmd +, -, 0 and Ctrl+wheel (trackpad pinch) are handled
// here instead, on top of the fit-to-window scale.
const ZOOM_KEY = 'mbtZoom';
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
let userZoom = 1;
try {
    const storedZoom = parseFloat(localStorage.getItem(ZOOM_KEY));
    if (storedZoom >= ZOOM_MIN && storedZoom <= ZOOM_MAX) userZoom = storedZoom;
} catch (e) {}

function setUserZoom(z) {
    userZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));
    try { localStorage.setItem(ZOOM_KEY, String(userZoom)); } catch (e) {}
    resizeAppContainer();
}
function stepUserZoom(direction) {
    const next = direction > 0
        ? ZOOM_STEPS.find(s => s > userZoom + 0.001)
        : [...ZOOM_STEPS].reverse().find(s => s < userZoom - 0.001);
    if (next !== undefined) setUserZoom(next);
}
// Capture phase on window: runs before the game's own key handlers, so
// Ctrl+0 doesn't also type a "0" into the move box.
window.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key;
    const code = event.code;
    let handled = true;
    if (key === '+' || key === '=' || code === 'NumpadAdd') {
        stepUserZoom(1);
    } else if (key === '-' || key === '_' || code === 'NumpadSubtract') {
        stepUserZoom(-1);
    } else if (key === '0' || code === 'Digit0' || code === 'Numpad0') {
        setUserZoom(1);
    } else {
        handled = false;
    }
    if (handled) {
        event.preventDefault();
        event.stopImmediatePropagation();
    }
}, true);
window.addEventListener('wheel', (event) => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    setUserZoom(userZoom * Math.exp(-event.deltaY * 0.01));
}, { passive: false });

function repositionOpenModals() {
    let board, keyboard;
    const pipGuessScreenActive = getComputedStyle(document.getElementById('virtual-keyboardpip')).display !== 'none';
    if (pipGuessScreenActive) {
        keyboard = document.getElementById('virtual-keyboardpip');
        board = (IsItCube === 1) ? document.getElementById('controlscube') : document.getElementById('controlspip');
    } else if (IsItCube === 0) {
        board = document.getElementById('controls');
        keyboard = document.getElementById('virtual-keyboard');
    } else {
        board = document.getElementById('controlscube');
        keyboard = document.getElementById('virtual-keyboardcube');
    }
    const boardBottom = board.offsetTop;
    const keyboardBottom = keyboard.offsetTop + keyboard.offsetHeight;
    const remainingHeight = keyboardBottom - boardBottom;

    const tutoModal = document.getElementById('tutoModal');
    if (tutoModal && tutoModal.style.display === 'block') {
        const content = document.getElementById('tutocontainer');
        content.style.marginTop = boardBottom + "px";
        content.style.height = remainingHeight + "px";
        document.getElementById('tutoContent').style.height = (remainingHeight - document.querySelector("#tutocontainer h2").offsetHeight) + "px";
    }
    const lgModal = document.getElementById('lgModal');
    if (lgModal && lgModal.style.display === 'block') {
        const content = document.getElementById('lgcontainer');
        content.style.marginTop = boardBottom + "px";
        content.style.height = remainingHeight + "px";
    }
    const hintsModal = document.getElementById('hintsListModal');
    if (hintsModal && hintsModal.style.display === 'block') {
        const content = document.getElementById('hintscontainer');
        content.style.marginTop = boardBottom + "px";
        content.style.height = remainingHeight + "px";
        document.getElementById('hintsListContent').style.height = (remainingHeight - document.querySelector("#hintscontainer h2").offsetHeight) + "px";
    }
    const gameListModal = document.getElementById('gameListModal');
    if (gameListModal && gameListModal.style.display === 'block') {
        const content = document.getElementById('gameListModalcont');
        content.style.marginTop = boardBottom + "px";
        content.style.height = remainingHeight + "px";
        document.getElementById('gameListContent').style.height = (remainingHeight - document.querySelector("#gameListModalcont h2").offsetHeight) + "px";
    }
}
window.addEventListener('resize', repositionOpenModals);


// ********************
// Alert at Launch
// ********************

function mbtTuto(device) {
    if (!window.pendingShareID) {
        document.getElementById('mbt-button').disabled = true;
        let alertTuto = "";
        if (device === 0) {
            alertTuto = "";
        } else if (device === 1) {
            alertTuto = TutoSmart;
        } else if (device === 2) {
            alertTuto = TutoLarge;
        }
        const modal = document.getElementById('tutoModal');
        const contentElement = document.getElementById('tutoContent');
        let board;
        let keyboard;
        modal.style.display = 'block';
        if (IsItCube === 0) {
            board = document.getElementById('controls');
            keyboard = document.getElementById('virtual-keyboard');
        } else {
            board = document.getElementById('controlscube');
            keyboard = document.getElementById('virtual-keyboardcube');
        }
        const content = document.getElementById('tutocontainer');
        const subcontent = document.getElementById('tutoContent');
        const h2Height = document.querySelector("#tutocontainer h2").offsetHeight;
        const boardBottom = board.offsetTop;
        const keyboardBottom = keyboard.offsetTop + keyboard.offsetHeight;
        content.style.marginTop = boardBottom + "px";
        const remainingHeight = keyboardBottom - boardBottom;
        content.style.height = remainingHeight + "px";
        const subremainingHeight = remainingHeight - h2Height;
        subcontent.style.height = subremainingHeight + "px";
        contentElement.innerHTML = "<i>" + alertTuto + "</i>";
    }
}

function run_tuto() {
    document.getElementById('mbt-button').disabled = false;
    document.getElementById('tutoModal').style.display = 'none';
    CheckerCubeMix();
}

function showLangChoice(device) {
    window.pendingTutoDevice = device;
    if (typeof pageLang !== 'undefined' && pageLang === 'en' && !window.pendingShareID && !localStorage.getItem('langModalShown')) {
        const navLang = (navigator.language || '').slice(0, 2).toLowerCase();
        const langData = {
            fr: {
                url: 'fr.html',
                en: TextLgFR,
                target: TextTradLgFR
            },
            es: {
                url: 'es.html',
                en: TextLgES,
                target: TextTradLgES
            },
            de: {
                url: 'de.html',
                en: TextLgDE,
                target: TextTradLgDE
            },
            tr: {
                url: 'tr.html',
                en: TextLgTR,
                target: TextTradLgTR
            }
        };
        const choice = langData[navLang];
        if (choice) {
            window.pendingLangTarget = choice.url;
            document.getElementById('lgmodalsub').innerHTML = TextModalSub;
            document.getElementById('lgmodalen').innerHTML = choice.en;
            document.getElementById('lgmodaltarget').innerHTML = choice.target;
            document.getElementById('mbt-button').disabled = true;
            document.getElementById('lgModal').style.display = 'block';
            repositionOpenModals();
            return;
        }
    }
    mbtTuto(device);
}

function cancelLg() {
    localStorage.setItem('langModalShown', '1');
    document.getElementById('lgModal').style.display = 'none';
    mbtTuto(window.pendingTutoDevice);
}

function changeLg() {
    if (window.lgModalPurpose === 'whatsnew') {
        localStorage.setItem('lastSeenWhatsNew', String(VersWhatNew));
        document.getElementById('lgModal').style.display = 'none';
        document.getElementById('mbt-button').disabled = false;
        return;
    }
    localStorage.setItem('langModalShown', '1');
    if (window.pendingLangTarget) {
        localStorage.setItem('langPref', window.pendingLangTarget.replace('.html', ''));
        window.location.href = './' + window.pendingLangTarget;
    }
}

function checkWhatsNew() {
    if (window.pendingShareID) return;
    const seenWhatsNew = localStorage.getItem('lastSeenWhatsNew');
    if (seenWhatsNew === String(VersWhatNew)) return;
    window.lgModalPurpose = 'whatsnew';
    const subByLang = {
        en: TextModalSubEN,
        fr: TextModalSubFR,
        es: TextModalSubES,
        de: TextModalSubDE,
        tr: TextModalSubTR
    };
    document.getElementById('lgmodalsub').innerHTML = subByLang[pageLang] || TextModalSubEN;
    document.getElementById('lgmodalen').innerHTML = TextWhatNew;
    document.getElementById('lgmodaltarget').style.display = 'none';
    document.getElementById('run_clg').style.display = 'none';
    document.getElementById('run_lg').textContent = BtnWhatNew;
    document.getElementById('mbt-button').disabled = true;
    document.getElementById('lgModal').style.display = 'block';
    repositionOpenModals();
}

function checkDeviceAndAlert() {
    const STATS_KEY = 'backgammonRankStats';
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : null;
    } catch {
        stats = null;
    }
    let isFirstOpening = true;
    if (stats) {
        const categories = ["opening", "middle", "bearoff"];
        isFirstOpening = categories.every(cat => {
            const catStats = stats[cat];
            return !catStats || catStats.totalRunsPlayed === 0;
        });
    }
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.navigator.standalone ||
        document.referrer.includes('android-app://');
    if (isStandalone) {
        window.addEventListener('load', () => {
            const playStoreBtn = document.getElementById('PlayStore');
            if (playStoreBtn) playStoreBtn.style.display = 'none';
            if (isFirstOpening) {
                showLangChoice(0);
            } else {
                checkWhatsNew();
            }
        });
        return;
    }
    if (!isFirstOpening) {
        window.addEventListener('load', checkWhatsNew);
        return;
    }
    const mobileIndicators = [
        /Android/i, /webOS/i, /iPhone/i, /iPod/i, /BlackBerry/i, /IEMobile/i, /Opera Mini/i,
    ];
    const tabletIndicators = [
        /iPad/i, /Tablet/i, /Nexus 7/i, /SM-T/i, /KFAPWI/i,
    ];
    const userAgent = navigator.userAgent;
    let isMobile = false;
    let isTablet = false;
    for (const indicator of mobileIndicators) {
        if (userAgent.match(indicator)) {
            isMobile = true;
            break;
        }
    }
    for (const indicator of tabletIndicators) {
        if (userAgent.match(indicator)) {
            isTablet = true;
            break;
        }
    }
    const isLargeScreen = window.innerWidth > 768 || window.innerHeight > 768;
    const isWebsiteLargeScreen = (!isMobile && isLargeScreen) || isTablet;
    if (isWebsiteLargeScreen) {
        window.addEventListener('load', () => {
            showLangChoice(2);
            document.getElementById('PlayStore').style.display = 'none';
        });
    } else {
        window.addEventListener('load', () => {
            showLangChoice(1);
        });
    }
}
const MONTHLY_ALERT_KEY = 'mbt_last_monthly_alert';
const MONTHLY_ALERT_DELAY = 30 * 24 * 60 * 60 * 1000;
const MONTHLY_ALERT_NEW_USER_OFFSET = 21 * 24 * 60 * 60 * 1000;
async function checkMonthlyAlert() {
    if (window.pendingShareID) return;
    const STATS_KEY = 'backgammonRankStats';
    let stats = null;
    try {
        const stored = localStorage.getItem(STATS_KEY);
        stats = stored ? JSON.parse(stored) : null;
    } catch (e) {}
    const categories = ["opening", "middle", "bearoff"];
    const isNewUser = !stats || categories.every(cat => {
        const catStats = stats[cat];
        return !catStats || catStats.totalRunsPlayed === 0;
    });
    const now = Date.now();
    let lastAlert = null;
    try {
        const stored = localStorage.getItem(MONTHLY_ALERT_KEY);
        if (stored) lastAlert = parseInt(stored, 10);
    } catch (e) {}
    if (isNewUser) {
        if (!lastAlert) {
            try {
                localStorage.setItem(MONTHLY_ALERT_KEY, (now - MONTHLY_ALERT_NEW_USER_OFFSET).toString());
            } catch (e) {}
        }
        return;
    }
    const shouldAlert = !lastAlert || (now - lastAlert) >= MONTHLY_ALERT_DELAY;
    if (!shouldAlert) return;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.navigator.standalone ||
        document.referrer.includes('android-app://');
    const message = isStandalone ? AlertMonthlyExport : AlertMonthlyPWA;
    await mbtAlert(message, 0);
    try {
        localStorage.setItem(MONTHLY_ALERT_KEY, now.toString());
    } catch (e) {}
}

function scheduleMonthlyAlert() {
    window.addEventListener('load', () => {
        setTimeout(checkMonthlyAlert, 1500);
    });
}
scheduleMonthlyAlert();
document.addEventListener('DOMContentLoaded', checkDeviceAndAlert);

const REVIEW_PROMPT_COUNT_KEY = 'mbt_review_prompt_sim_count';
const REVIEW_PROMPT_DONE_KEY = 'mbt_review_prompt_done';
const REVIEW_PROMPT_FIRST_THRESHOLD = 50;
const REVIEW_PROMPT_REPEAT_INTERVAL = 200;
const REVIEW_PROMPT_NEXT_TARGET_KEY = 'mbt_review_prompt_next_target';

function getExistingTotalRunsPlayed() {
    let stats = null;
    try {
        const stored = localStorage.getItem(STATS_KEY);
        stats = stored ? JSON.parse(stored) : null;
    } catch (e) {}
    if (!stats) return 0;
    const keys = ['opening', 'middle', 'bearoff', 'money', 'match5', 'match11'];
    let total = 0;
    for (const k of keys) {
        if (stats[k] && typeof stats[k].totalRunsPlayed === 'number') {
            total += stats[k].totalRunsPlayed;
        }
    }
    return total;
}

async function checkReviewPrompt() {
    let isPlayStoreApp = false;
    try {
        isPlayStoreApp = sessionStorage.getItem('mbt_is_play_store_session') === '1';
    } catch (e) {}
    if (!isPlayStoreApp) return;
    try {
        if (localStorage.getItem(REVIEW_PROMPT_DONE_KEY)) return;
    } catch (e) {}
    let count;
    try {
        const stored = localStorage.getItem(REVIEW_PROMPT_COUNT_KEY);
        count = stored !== null ? parseInt(stored, 10) : getExistingTotalRunsPlayed();
    } catch (e) {
        count = 0;
    }
    count++;
    try {
        localStorage.setItem(REVIEW_PROMPT_COUNT_KEY, count.toString());
    } catch (e) {}
    let nextTarget;
    try {
        const storedTarget = localStorage.getItem(REVIEW_PROMPT_NEXT_TARGET_KEY);
        nextTarget = storedTarget !== null ? parseInt(storedTarget, 10) : REVIEW_PROMPT_FIRST_THRESHOLD;
    } catch (e) {
        nextTarget = REVIEW_PROMPT_FIRST_THRESHOLD;
    }
    if (count < nextTarget) return;
    if (dailyCheckInActive) return;
    const confirmed = await mbtAlert(AlertReviewPrompt, 1);
    if (confirmed) {
        try {
            localStorage.setItem(REVIEW_PROMPT_DONE_KEY, '1');
        } catch (e) {}
        const appId = 'com.mbt.trainer';
        const isAndroid = /Android/i.test(navigator.userAgent);
        if (isAndroid) {
            window.location.href = `market://details?id=${appId}`;
        } else {
            window.open(`https://play.google.com/store/apps/details?id=${appId}`, '_blank');
        }
    } else {
        try {
            localStorage.setItem(REVIEW_PROMPT_NEXT_TARGET_KEY, (nextTarget + REVIEW_PROMPT_REPEAT_INTERVAL).toString());
        } catch (e) {}
    }
}

// **********************
// Session tracking
// **********************
function trackActiveSession() {
    const STORAGE_KEY = 'mbt_last_session';
    const EIGHT_HOURS = 8 * 60 * 60 * 1000;
    const now = Date.now();
    let lastSession = null;
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) lastSession = parseInt(stored, 10);
    } catch (e) {}
    const isFirstTime = !lastSession;
    const shouldTrack = isFirstTime || (now - lastSession) >= EIGHT_HOURS;
    if (shouldTrack) {
        try {
            localStorage.setItem(STORAGE_KEY, now.toString());
        } catch (e) {}
        if (window.goatcounter && window.goatcounter.count) {
            if (isFirstTime) {
                window.goatcounter.count({
                    path: 'new-user',
                    title: 'New User',
                    event: true
                });
            } else {
                window.goatcounter.count({
                    path: 'active-session',
                    title: 'Active Session',
                    event: true
                });
            }
        }
    }
}

// ##############
// ### INTERFACE ###
// ##############

// *******
// Alertes
// *******
function mbtAlert(textvariable, type, customLabels) {
    return new Promise((resolve) => {
        const modal = document.getElementById('mbt-modal-alert');
        const message = document.getElementById('mbt-alert-message');
        const actions = document.getElementById('mbt-alert-actions');
        message.innerText = textvariable;
        actions.innerHTML = '';
        modal.style.display = 'flex';
        const btnStyle = "flex: 1 1 0; min-width: 0; max-width: 160px; padding: 10px 16px; font-size: 16px; cursor: pointer; border-radius: 5px; border: none; font-family: 'Afacad Flux'; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box;";
        const dismiss = (result) => {
            modal.style.display = 'none';
            document.removeEventListener('keydown', escHandler);
            resolve(result);
        };
        const escHandler = (e) => {
            if (e.key === 'Escape' && type === 1) {
                e.preventDefault();
                dismiss(false);
            }
        };
        document.addEventListener('keydown', escHandler);
        if (type === 1) {
            const btnCancel = document.createElement('button');
            btnCancel.innerText = (customLabels && customLabels.cancel) || (typeof TextCancel !== 'undefined' ? TextCancel : AlertCancel);
            btnCancel.style.cssText = btnStyle + "background-color: transparent;border: 0px solid var(--color-dark);border-bottom:1px solid var(--color-medium);color: var(--color-light);";
            btnCancel.onclick = () => dismiss(false);
            actions.appendChild(btnCancel);
        }
        const btnOk = document.createElement('button');
        btnOk.innerText = (customLabels && customLabels.ok) || "OK";
        btnOk.style.cssText = btnStyle + "background-color: var(--color-light); color: var(--color-accent);";
        btnOk.onclick = () => dismiss(true);
        actions.appendChild(btnOk);
    });
}

// **********************
// Checker Play Or Cube
// **********************
let mbtversionok = 0;
let IsItCube = 0;
let IsItMix = 0;
let IsItPip = 0;
let gainGuessPending = false;
let cubeDecisionPending = false;
let lastMixWasCube = false;

function mbtCheckerPlay() {
    document.querySelectorAll('.itiscube').forEach(el => el.classList.remove('is-visible'));
    document.querySelectorAll('.itischecker').forEach(el => el.classList.remove('is-visible'));
    document.querySelectorAll('.itispip').forEach(el => el.classList.remove('is-visible-pip'));
    document.querySelectorAll('.ko-dice-section').forEach(el => el.style.display = '');
    document.getElementById('virtual-keyboard').style.display = 'block';
    document.getElementById('checker-move-rows').style.display = 'block';
    document.getElementById('result_text').style.display = 'flex';
    document.getElementById('controls').style.display = 'flex';
    const controlsOrig = document.getElementById('controls');
    const runSimBtn = document.getElementById('run_simulation');
    controlsOrig.insertBefore(document.getElementById('dice1top'), document.getElementById('command_text'));
    controlsOrig.insertBefore(document.getElementById('dice2top'), document.getElementById('command_text'));
    controlsOrig.appendChild(runSimBtn);
    document.getElementById('controlspip').style.display = 'none';
    document.getElementById('controlscube').style.display = 'none';
    document.getElementById('result_textcube').style.display = 'none';
    document.getElementById('virtual-keyboardcube').style.display = 'none';
    document.getElementById('result_pip').style.display = 'none';
    document.getElementById('virtual-keyboardpip').style.display = 'none';
    const checkerUtilityRow = document.getElementById('checker-utility-row');
    const commandForm = document.getElementById('command_form');
    const gameTypeBtnCP = document.getElementById('single-gametype-selector');
    checkerUtilityRow.insertBefore(gameTypeBtnCP, commandForm);
    checkerUtilityRow.insertBefore(document.getElementById('gamelist'), commandForm);
    checkerUtilityRow.insertBefore(document.getElementById('hintslist'), commandForm);
    checkerUtilityRow.insertBefore(checkerUtilityRow.querySelector('.touchshow[data-key="clear"]'), commandForm);
    updateGameTypeButton(gameTypeBtnCP);
    document.getElementById('pip-utility-row').style.display = 'none';
    document.getElementById('gamelist').disabled = true;
    document.getElementById('hintslist').disabled = true;
    boardReadyForInput = false;
    setSubmitButtonState(true);
}

function mbtCube() {
    cubeDecisionPending = false;
    document.querySelectorAll('.itiscube').forEach(el => el.classList.add('is-visible'));
    document.querySelectorAll('.itischecker').forEach(el => el.classList.add('is-visible'));
    document.querySelectorAll('.itispip').forEach(el => el.classList.remove('is-visible-pip'));
    document.querySelectorAll('.ko-dice-section').forEach(el => el.style.display = 'none');
    document.getElementById('virtual-keyboard').style.display = 'none';
    document.getElementById('result_text').style.display = 'none';
    document.getElementById('controls').style.display = 'none';
    const controlsOrig = document.getElementById('controls');
    const runSimBtn = document.getElementById('run_simulation');
    controlsOrig.insertBefore(document.getElementById('dice1top'), document.getElementById('command_text'));
    controlsOrig.insertBefore(document.getElementById('dice2top'), document.getElementById('command_text'));
    controlsOrig.appendChild(runSimBtn);
    document.getElementById('controlspip').style.display = 'none';
    document.getElementById('controlscube').style.display = 'flex';
    document.getElementById('result_textcube').style.display = 'flex';
    document.getElementById('virtual-keyboardcube').style.display = 'block';
    document.getElementById('result_pip').style.display = 'none';
    document.getElementById('virtual-keyboardpip').style.display = 'none';
    document.getElementById('btncube1').disabled = true;
    document.getElementById('btncube2').disabled = true;
    document.getElementById('run_simulationcube').disabled = false;
    const cubeUtilityRow = document.getElementById('cube-utility-row');
    const matchSelectorBtn = document.getElementById('single-match-selector');
    cubeUtilityRow.insertBefore(matchSelectorBtn, document.getElementById('gamelistcube'));
    matchSelectorBtn.disabled = false;
    updateMatchLengthButton(matchSelectorBtn);
    document.getElementById('gamelistcube').disabled = true;
    document.getElementById('hintslistcube').disabled = true;
    document.getElementById('gnubg_log').innerHTML = "";
    boardReadyForInput = false;
}

function ensurePipUtilityRowReady() {
    const pipUtilityRow = document.getElementById('pip-utility-row');
    const isMixCubeTurn = (IsItCube === 1);
    const gameTypeBtn = document.getElementById('single-gametype-selector');
    const matchSelectorBtn = document.getElementById('single-match-selector');
    if (isMixCubeTurn) {
        const checkerUtilityRow = document.getElementById('checker-utility-row');
        const commandForm = document.getElementById('command_form');
        checkerUtilityRow.insertBefore(gameTypeBtn, commandForm);
        checkerUtilityRow.insertBefore(checkerUtilityRow.querySelector('.touchshow[data-key="clear"]'), commandForm);
        pipUtilityRow.appendChild(matchSelectorBtn);
    } else {
        const cubeUtilityRow = document.getElementById('cube-utility-row');
        cubeUtilityRow.insertBefore(matchSelectorBtn, document.getElementById('gamelistcube'));
        pipUtilityRow.appendChild(gameTypeBtn);
    }
    const selectorBtn = isMixCubeTurn ? matchSelectorBtn : gameTypeBtn;
    pipUtilityRow.appendChild(document.getElementById('gamelist'));
    pipUtilityRow.appendChild(document.getElementById('hintslist'));
    pipUtilityRow.appendChild(document.getElementById('pip-submit'));
    pipUtilityRow.appendChild(document.getElementById('gain-submit'));
    pipUtilityRow.style.display = 'flex';
    if (isMixCubeTurn) {
        updateMatchLengthButton(selectorBtn);
    } else {
        updateGameTypeButton(selectorBtn);
    }
}

function mbtPip() {
    gainGuessPending = false;
    showOpponentDiceColor();
    document.querySelectorAll('.itiscube').forEach(el => el.classList.remove('is-visible'));
    document.querySelectorAll('.itischecker').forEach(el => el.classList.add('is-visible'));
    document.querySelectorAll('.itispip').forEach(el => el.classList.add('is-visible-pip'));
    document.querySelectorAll('.ko-dice-section').forEach(el => el.style.display = '');
    document.getElementById('virtual-keyboard').style.display = 'none';
    document.getElementById('result_text').style.display = 'flex';
    document.getElementById('controls').style.display = 'none';
    const controlsPip = document.getElementById('controlspip');
    controlsPip.appendChild(document.getElementById('dice1top'));
    controlsPip.appendChild(document.getElementById('dice2top'));
    controlsPip.appendChild(document.getElementById('pipModeLabel'));
    controlsPip.appendChild(document.getElementById('run_simulation'));
    controlsPip.style.display = 'flex';
    document.getElementById('controlscube').style.display = 'none';
    document.getElementById('result_textcube').style.display = 'none';
    document.getElementById('virtual-keyboardcube').style.display = 'none';
    document.getElementById('result_pip').style.display = 'none';
    document.getElementById('virtual-keyboardpip').style.display = 'block';
    ensurePipUtilityRowReady();
    document.getElementById('gamelist').disabled = true;
    document.getElementById('hintslist').disabled = true;
    boardReadyForInput = false;
    if (showPipGuess) {
        showPipGuessRow();
        document.getElementById('pip-submit').disabled = true;
    } else if (gainGuessMode !== 'off') {
        showGainGuessRow();
        document.getElementById('gain-submit').disabled = true;
    } else {
        updatePipFillerRows();
    }
    document.getElementById('pip-guess-inline-row').style.display = 'none';
    document.getElementById('pip-guess-inline-row-relative').style.display = 'none';
    document.getElementById('gain-guess-label').style.display = 'none';
    document.getElementById('pip-rest-label').style.display = 'inline';
}

function toggleModeDropdown() {
    const dropdown = document.getElementById('mode-dropdown');
    const isOpen = dropdown.style.display === 'flex';
    if (!isOpen) {
        const currentState = document.getElementById('mbt-button').dataset.state;
        dropdown.querySelectorAll('button[data-state]').forEach(btn => {
            btn.style.display = (btn.dataset.state === currentState) ? 'none' : '';
        });
    }
    dropdown.style.display = isOpen ? 'none' : 'flex';
}

document.addEventListener('click', (e) => {
    const wrapper = document.getElementById('mode-selector-wrapper');
    const dropdown = document.getElementById('mode-dropdown');
    if (wrapper && dropdown && dropdown.style.display === 'flex' && !wrapper.contains(e.target)) {
        dropdown.style.display = 'none';
    }
});

const MODE_CYCLE_ORDER = ['empty', '64', '167', 'o'];

async function switchToMode(target) {
    document.getElementById('mode-dropdown').style.display = 'none';
    if (dailyCheckInActive) {
        cancelDailyCheckIn();
        return;
    }
    const bouton = document.getElementById('mbt-button');
    if (bouton.dataset.state === target) return;
    await applyModeState(target);
}

async function applyModeState(target) {
    updateDiceColors();
    const elements = [
        'virtual-keyboard',
        'virtual-keyboardcube',
        'dice1cube',
        'cubeMatch',
        'dice1top',
        'dice2top',
        'command_text'
    ];
    document.getElementById("run_anwser").innerHTML = TextWelc;
    document.getElementById("cube_anwser").innerHTML = TextWelc;
    const bouton = document.getElementById("mbt-button");
    if (target === "64") {
        IsItCube = 1;
        IsItMix = 0;
        IsItPip = 0;
        document.querySelectorAll('.hide-in-mix-or-pip').forEach(el => el.style.display = '');
        document.querySelectorAll('.itispip-hide').forEach(el => el.style.display = '');
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '1';
        });
        bouton.innerHTML = "64";
        bouton.dataset.state = "64";
        mbtCube();
        await sequenceCommand("new game", SequenceTimeMove);
        await sequenceCommand("set cube use on", SequenceTimeMove);
        await sequenceCommand("set crawford off", SequenceTimeMove);
        await sequenceCommand("set beavers 0", SequenceTimeMove);
        await sequenceCommand("new game", SequenceTimeMove);
    } else if (target === "o") {
        IsItCube = 0;
        IsItMix = 1;
        IsItPip = 0;
        document.querySelectorAll('.hide-in-mix-or-pip').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.itispip-hide').forEach(el => el.style.display = '');
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '0';
        });
        bouton.innerHTML = "o";
        bouton.dataset.state = "o";
        mbtCheckerPlay();
        await sequenceCommand("set cube use off", SequenceTimeMove);
        await sequenceCommand("set jacoby off", SequenceTimeMove);
        await sequenceCommand("new game", SequenceTimeMove);
    } else if (target === "167") {
        IsItCube = 0;
        IsItMix = 0;
        IsItPip = 1;
        document.querySelectorAll('.hide-in-mix-or-pip').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.itispip-hide').forEach(el => el.style.display = 'none');
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '1';
        });
        bouton.innerHTML = "167";
        bouton.dataset.state = "167";
        mbtPip();
        await sequenceCommand("set cube use off", SequenceTimeMove);
        await sequenceCommand("set jacoby off", SequenceTimeMove);
        await sequenceCommand("new game", SequenceTimeMove);
    } else {
        IsItMix = 0;
        IsItCube = 0;
        IsItPip = 0;
        document.querySelectorAll('.hide-in-mix-or-pip').forEach(el => el.style.display = '');
        document.querySelectorAll('.itispip-hide').forEach(el => el.style.display = '');
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '1';
        });
        bouton.innerHTML = "";
        bouton.dataset.state = "empty";
        mbtCheckerPlay();
        await sequenceCommand("set cube use off", SequenceTimeMove);
        await sequenceCommand("set jacoby off", SequenceTimeMove);
        await sequenceCommand("new game", SequenceTimeMove);
    }
    document.getElementById('hintsListModal').style.display = 'none';
    document.getElementById('gameListModal').style.display = 'none';
    if (IsItMix != 1) {
        document.getElementById('command_text').value = '';
        hideAllDiceDots();
        document.querySelector('#dice1cube i').textContent = '64';

        document.getElementById("cubeMatch").innerHTML = getUnderlinedName("GNUbg", opponentColor) + " 0 - 0 " + getUnderlinedName(TextMe, playerColor) + " [0]";
        document.getElementById('btncube1').classList.remove('selected');
        document.getElementById('btncube2').classList.remove('selected');
        if (IsItPip !== 1) {
            hidePipGuessRow();
            hideGainGuessRow();
        }
        const resetBtn1 = document.getElementById('btncube1');
        const resetBtn2 = document.getElementById('btncube2');
        resetBtn1.textContent = CubeHintDouble;
        resetBtn1.dataset.key = "double";
        resetBtn1.disabled = true;
        resetBtn2.textContent = CubeHintNoDouble;
        resetBtn2.dataset.key = "nodouble";
        resetBtn2.disabled = true;
    }
    updateOverallRating();
}

async function mbtversion() {
    if (dailyCheckInActive) {
        cancelDailyCheckIn();
        return;
    }
    const bouton = document.getElementById("mbt-button");
    const currentIndex = MODE_CYCLE_ORDER.indexOf(bouton.dataset.state);
    const nextTarget = MODE_CYCLE_ORDER[(currentIndex + 1) % MODE_CYCLE_ORDER.length];
    await applyModeState(nextTarget);
}

// *************************
// Mode de jeu CheckerPlay
// *************************
const GAME_TYPES = {
    1: {
        name: TypeMix,
        next: 2
    },
    2: {
        name: TypeOpen,
        next: 3
    },
    3: {
        name: TypeMid,
        next: 4
    },
    4: {
        name: TypeEnd,
        next: 1
    }
};
let activeGameType = 1;

function updateGameTypeButton(buttonElement) {
    const currentType = GAME_TYPES[activeGameType];
    if (buttonElement) {
        buttonElement.textContent = currentType.name;
        buttonElement.setAttribute('data-type', activeGameType);
    }
}
document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('single-gametype-selector');
    if (button) {
        updateGameTypeButton(button);
        button.addEventListener('click', function() {
            const nextType = GAME_TYPES[activeGameType].next;
            activeGameType = nextType;
            updateGameTypeButton(this);
        });
    }
});

function getGameTypeSettings() {
    let type = 'classic';
    let min = 0;
    let max = 0;
    const currentType = activeGameType;
    switch (currentType) {
        case 2:
            type = 'opening';
            min = 0;
            max = 3;
            break;
        case 3:
            type = 'middle';
            min = 4;
            max = 16;
            break;
        case 4:
            type = 'bearoff';
            min = 17;
            max = 27;
            break;
        case 1:
        default:
            type = 'classic';
            min = 0;
            max = 0;
            break;
    }
    return {
        type: type,
        min: min,
        max: max
    };
}

// *****************
// Mode de jeu Cube
// *****************
const MATCH_LENGTH = {
    1: {
        name: TypeMix,
        next: 2
    },
    2: {
        name: TextMatchMG,
        next: 3
    },
    3: {
        name: TextMatch5P,
        next: 4
    },
    4: {
        name: TextMatch11P,
        next: 1
    }
};
let activeMatchLength = 1;

function updateMatchLengthButton(buttonElementM) {
    const currentMatch = MATCH_LENGTH[activeMatchLength];
    if (buttonElementM) {
        buttonElementM.textContent = currentMatch.name;
        buttonElementM.setAttribute('data-type', activeMatchLength);
    }
}
document.addEventListener('DOMContentLoaded', () => {
    const buttonM = document.getElementById('single-match-selector');
    if (buttonM) {
        updateMatchLengthButton(buttonM);
        buttonM.addEventListener('click', function() {
            const nextTypeM = MATCH_LENGTH[activeMatchLength].next;
            activeMatchLength = nextTypeM;
            updateMatchLengthButton(this);
        });
    }
});

function getMatchLengthSettings() {
    let typeM = 1;
    const currentLength = activeMatchLength;
    switch (currentLength) {
        case 2:
            typeM = 0;
            break;
        case 3:
            typeM = 5;
            break;
        case 4:
            typeM = 11;
            break;
        case 1:
        default:
            typeM = 1;
            break;
    }
    return {
        typeM: typeM
    };
}

// *******
// Modals
// *******
function toggleMore() {
    const btns = document.querySelectorAll('.more-btn');
    const btn = document.querySelector('button[onclick="toggleMore()"]');
    const isHidden = btn.textContent !== '−';
    btns.forEach(b => {
        if (isHidden) {
            const modeHidden = (b.classList.contains('hide-in-mix-or-pip') && (IsItMix === 1 || IsItPip === 1)) ||
                (b.classList.contains('hide-in-mix') && IsItMix === 1);
            if (!modeHidden) b.style.display = 'flex';
        } else {
            b.style.display = 'none';
        }
    });
    btn.textContent = isHidden ? '−' : '+';
}

function showModal(modalId, tab) {
    document.querySelectorAll('.more-btn').forEach(b => b.style.display = 'none');
    const moreBtn = document.querySelector('button[onclick="toggleMore()"]');
    if (moreBtn) moreBtn.textContent = '+';

    if (dailyCheckInActive) {
        cancelDailyCheckIn();
        return;
    }
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = "block";
        showTab(tab || 'stats');
        trackActiveSession();
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = "none";
    }
}

function showTab(tabId) {
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.style.display = 'none';
    });
    const selectedTab = document.getElementById(tabId + '-tab');
    if (selectedTab) {
        selectedTab.style.display = 'block';
    }
    const tabButtons = document.querySelectorAll('#modal-tabs button, .more-btn');
    tabButtons.forEach(button => {
        button.classList.remove('active-tab');
    });
    const activeButton = Array.from(tabButtons).find(button => {
        return button.getAttribute('onclick') === `showTab('${tabId}')`;
    });
    if (activeButton) {
        activeButton.classList.add('active-tab');
    }
    if (tabId === 'daily') {
        displayDailyCheckIn();
    }
    if (tabId === 'mypos') {
        renderMyPositions();
    }
}
document.addEventListener('DOMContentLoaded', () => {
    showTab('stats');
});

// *****
// Hints
// *****
let lastUserRank = -1;
async function showhintslist() {
    const modal = document.getElementById('hintsListModal');
    const contentElement = document.getElementById('hintsListContent');
    let board;
    let keyboard;
    modal.style.display = 'block';
    const pipGuessScreenActive = getComputedStyle(document.getElementById('virtual-keyboardpip')).display !== 'none';
    if (pipGuessScreenActive) {
        keyboard = document.getElementById('virtual-keyboardpip');
        board = (IsItCube === 1) ? document.getElementById('controlscube') : document.getElementById('controlspip');
    } else if (IsItCube === 0) {
        board = document.getElementById('controls');
        keyboard = document.getElementById('virtual-keyboard');
    } else {
        board = document.getElementById('controlscube');
        keyboard = document.getElementById('virtual-keyboardcube');
    }
    const content = document.getElementById('hintscontainer');
    const subcontent = document.getElementById('hintsListContent');
    const h2Height = document.querySelector("#hintscontainer h2").offsetHeight;
    const boardBottom = board.offsetTop;
    const keyboardBottom = keyboard.offsetTop + keyboard.offsetHeight;
    content.style.marginTop = boardBottom + "px";
    const remainingHeight = keyboardBottom - boardBottom;
    content.style.height = remainingHeight + "px";
    const subremainingHeight = remainingHeight - h2Height;
    subcontent.style.height = subremainingHeight + "px";
    if (IsItPip === 1) {
        const item = rawHintsForEquity && rawHintsForEquity[0];
        let probaHtml = "";
        if (item) {
            probaHtml = "<p></br>" + getUnderlinedName(TextGainHintMe, playerColor) + "Win:" + percentBef + (item.MeWin * 100).toFixed(1) + percentAft + " &middot; G:" + percentBef + (item.MeGam * 100).toFixed(1) + percentAft + " &middot; BG:" + percentBef + (item.MeBack * 100).toFixed(1) + percentAft + "</p>" +
                "<p>" + getUnderlinedName(TextGainHintGnubg, opponentColor) + "Win:" + percentBef + (item.AdWin * 100).toFixed(1) + percentAft + " &middot; G:" + percentBef + (item.AdGam * 100).toFixed(1) + percentAft + " &middot; BG:" + percentBef + (item.AdBack * 100).toFixed(1) + percentAft + "</p>";
        }
        contentElement.innerHTML = probaHtml + "<button id=\"screenshots\" onclick=\"capture()\">" + TextScreenshot + "</button>";
    } else if (IsItCube === 0) {
        const moveHintsElement = document.getElementById("move_hints");
        contentElement.innerHTML = "<div id=\"tutorPanel\"></div>" + moveHintsElement.innerHTML + "<button id=\"screenshots\" onclick=\"capture()\">" + TextScreenshot + "</button><button id=\"shareid\" onclick=\"shareid(this)\">" + TextShare + "</button>" + myPosButtonHtml();
        if (typeof lastUserRank === 'number' && lastUserRank > 0) {
            contentElement.querySelectorAll('mark').forEach(u => {
                const parent = u.parentNode;
                while (u.firstChild) parent.insertBefore(u.firstChild, u);
                parent.removeChild(u);
            });
            const bolds = contentElement.querySelectorAll('b');
            bolds.forEach(b => {
                const txt = b.textContent.trim();
                const m = txt.match(/^(\d+)\s*.?\s*$/);
                if (m && Number(m[1]) === lastUserRank) {
                    b.innerHTML = b.innerHTML.replace(
                        /^(\s*)(\d+)(\s*)\.?(\s*)$/,
                        '$1<mark>$2</mark>$4'
                    );
                }
            });
        }
        renderTutor(null);
        await sequenceCommand(`set board ${window.positionID}`, SequenceTime);
        if (typeof lastUserRank === 'number' && lastUserRank > 0) {
            showHintArrows(lastUserRank - 1, true);
        }
    } else {
        const showMoneyHint = window.cubeHintShowMoney && window.moneyCubeHints;
        let displayedCubeHint = cubeDatasHint;
        if (showMoneyHint) {
            displayedCubeHint = (showprobascube === 2) ? window.moneyCubeHints.raw :
                (showprobascube === 1) ? window.moneyCubeHints.essential : window.moneyCubeHints.minimal;
        }
        let linkHtml = "";
        if (window.moneyCubeHints) {
            linkHtml = "<p><br/><i id=\"linkMG\" onclick=\"toggleMoneyCubeHint()\">" + (showMoneyHint ? LinkMGR : LinkMG) + "</i></p>";
        }
        const extraButtons = showMoneyHint ? "" : "<button id=\"screenshots\" onclick=\"capture()\">" + TextScreenshot + "</button><button id=\"shareid\" onclick=\"shareid(this)\">" + TextShare + "</button>" + myPosButtonHtml();
        contentElement.innerHTML = displayedCubeHint + linkHtml + "</br>" + extraButtons;
    }
}
async function hidehintslist() {
    document.getElementById('hintsListModal').style.display = 'none';
    window.cubeHintShowMoney = false;
    if (IsItCube === 0 && activeHintArrowMoves) {
        activeHintArrowMoves = null;
        drawBoardWithHighlight();
    }
}

function toggleMoneyCubeHint() {
    window.cubeHintShowMoney = !window.cubeHintShowMoney;
    showhintslist();
}

// **********
// Game List
// **********
async function showGameListReport() {
    const modal = document.getElementById('gameListModal');
    modal.style.display = 'block';
    let board;
    let keyboard;
    const pipGuessScreenActive = getComputedStyle(document.getElementById('virtual-keyboardpip')).display !== 'none';
    if (pipGuessScreenActive) {
        keyboard = document.getElementById('virtual-keyboardpip');
        board = (IsItCube === 1) ? document.getElementById('controlscube') : document.getElementById('controlspip');
    } else if (IsItCube === 0) {
        board = document.getElementById('controls');
        keyboard = document.getElementById('virtual-keyboard');
    } else {
        board = document.getElementById('controlscube');
        keyboard = document.getElementById('virtual-keyboardcube');
    }
    const content = document.getElementById('gameListModalcont');
    const subcontent = document.getElementById('gameListContent');
    const h2Height = document.querySelector("#gameListModalcont h2").offsetHeight;
    const boardBottom = board.offsetTop;
    const keyboardBottom = keyboard.offsetTop + keyboard.offsetHeight;
    content.style.marginTop = boardBottom + "px";
    const remainingHeight = keyboardBottom - boardBottom;
    content.style.height = remainingHeight + "px";
    const subremainingHeight = remainingHeight - h2Height;
    subcontent.style.height = subremainingHeight + "px";
    refreshColorUnderline('gameListContent');
}
async function copyGameListContentRunner(contentElement, btn) {
    if (contentElement && btn) {
        const originalText = btn.innerText;
        try {
            await navigator.clipboard.writeText(contentElement);
            btn.innerText = CopyOk;
            btn.style.pointerEvents = "none";
            setTimeout(() => {
                btn.innerText = originalText;
                btn.style.pointerEvents = "auto";
            }, 2000);
        } catch (err) {
            btn.innerText = CopyFail;
            setTimeout(() => {
                btn.innerText = originalText;
                btn.style.pointerEvents = "auto";
            }, 2000);
        }
    }
}
async function copyGameListContent(btn) {
    const contentElement = window.positionID + ":" + window.positionMatch;
    await copyGameListContentRunner(contentElement, btn);
}
async function copyGameListContentMatch(btn) {
    const contentElement = window.positionMatch;
    await copyGameListContentRunner(contentElement, btn);
}

// **********
// + - About
// **********
document.addEventListener("DOMContentLoaded", () => {
    const aboutTab = document.getElementById("about-tab");
    aboutTab.addEventListener("click", (event) => {
        const header = event.target.closest("h3");
        if (header && header.querySelector("span")) {
            const span = header.querySelector("span");
            const content = header.nextElementSibling;
            if (content && content.tagName === "P") {
                if (content.style.display === "block") {
                    content.style.display = "none";
                    span.textContent = "+";
                } else {
                    aboutTab.querySelectorAll("h3").forEach(h => {
                        const s = h.querySelector("span");
                        const c = h.nextElementSibling;
                        if (s && c && c.style.display === "block") {
                            c.style.display = "none";
                            s.textContent = "+";
                        }
                    });
                    content.style.display = "block";
                    span.textContent = "-";
                    header.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }
            }
        }
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const aboutTab = document.getElementById("def-tab");
    aboutTab.addEventListener("click", (event) => {
        const header = event.target.closest("h3");
        if (header && header.querySelector("span")) {
            const span = header.querySelector("span");
            const content = header.nextElementSibling;
            if (content && (content.tagName === "P" || content.tagName === "DIV")) {
                if (content.style.display === "block") {
                    content.style.display = "none";
                    span.textContent = "+";
                } else {
                    aboutTab.querySelectorAll("h3").forEach(h => {
                        const s = h.querySelector("span");
                        const c = h.nextElementSibling;
                        if (s && c && c.style.display === "block") {
                            c.style.display = "none";
                            s.textContent = "+";
                        }
                    });
                    content.style.display = "block";
                    span.textContent = "-";
                    header.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }
            }
        }
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const aboutTab = document.getElementById("set-tab");
    aboutTab.addEventListener("click", (event) => {
        const header = event.target.closest("h3");
        if (header && header.querySelector("span")) {
            const span = header.querySelector("span");
            const content = header.nextElementSibling;
            if (content && (content.tagName === "P" || content.tagName === "DIV")) {
                if (content.style.display === "block") {
                    content.style.display = "none";
                    span.textContent = "+";
                } else {
                    aboutTab.querySelectorAll("h3").forEach(h => {
                        const s = h.querySelector("span");
                        const c = h.nextElementSibling;
                        if (s && c && c.style.display === "block") {
                            c.style.display = "none";
                            s.textContent = "+";
                        }
                    });
                    content.style.display = "block";
                    span.textContent = "-";
                }
            }
        }
    });
});


// #############
// ### SETTINGS ###
// #############

// ************
// Player Level
// ************
let playerlevel = 0;
const playerlevel_KEY = 'backgammonplayerlevel';
let levelThresholdCP = Infinity;
let levelThresholdCube = Infinity;
let levelStopProb = 0;
let levelStopProbMix = 0;
const BEGINNER_THRESHOLD_CP = 0.04;
const BEGINNER_THRESHOLD_CUBE = 0.08;

function setPlayerLevel(level) {
    const playerlevelButtons = document.querySelectorAll('[data-playerlevel-button]');
    playerlevelButtons.forEach(btn => {
        btn.disabled = btn.dataset.playerlevel === level;
    });
    if (level === 'exp') {
        playerlevel = 2;
        levelThresholdCP = 0.03;
        levelThresholdCube = 0.07;
        levelStopProb = 2 / 3;
        levelStopProbMix = 1 / 4;
    } else if (level === 'int') {
        playerlevel = 1;
        levelThresholdCP = 0.06;
        levelThresholdCube = 0.12;
        levelStopProb = 2 / 3;
        levelStopProbMix = 1 / 4;
    } else if (level === 'beg') {
        playerlevel = 3;
        levelStopProb = 0;
        levelStopProbMix = 0;
    } else {
        playerlevel = 0;
        levelThresholdCP = Infinity;
        levelThresholdCube = Infinity;
        levelStopProb = 0;
        levelStopProbMix = 0;
    }
}
async function PlayerLevel(event) {
    const clickedBtn = event.currentTarget;
    const selectedplayerlevel = clickedBtn.dataset.playerlevel;
    if (selectedplayerlevel === "exp") {
        const confirmExpert = await mbtAlert(AlertMaster, 1);
        if (!confirmExpert) {
            return;
        }
    }
    if (selectedplayerlevel === "beg") {
        const confirmBeginner = await mbtAlert(AlertBeginner, 1);
        if (!confirmBeginner) {
            return;
        }
    }
    setPlayerLevel(selectedplayerlevel);
    try {
        localStorage.setItem(playerlevel_KEY, selectedplayerlevel);
    } catch (e) {}
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}

function applySavedplayerlevel() {
    let savedplayerlevel;
    try {
        savedplayerlevel = localStorage.getItem(playerlevel_KEY) || 'deb';
    } catch (e) {
        savedplayerlevel = 'deb';
    }
    setPlayerLevel(savedplayerlevel);
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedplayerlevel();

// *******
// Theme
// *******
let isWhitePlayer = false;

function updateColorButtonLabels(theme) {
    const colorButtons = document.querySelectorAll('[data-color-button]');
    colorButtons.forEach(btn => {
        const color = btn.dataset.color;
        if (theme === 'dark') {
            btn.textContent = (color === 'black') ? TextLight : TextDark;
        } else {
            btn.textContent = (color === 'black') ? TextDark : TextLight;
        }
    });
}

function setThemeButtonsDisabled(theme) {
    const themeButtons = document.querySelectorAll('[data-theme-button]');
    themeButtons.forEach(btn => {
        btn.disabled = btn.dataset.theme === theme;
    });
}
const THEME_KEY = 'backgammonTheme';

function changetheme() {
    const clickedBtn = event.target;
    const selectedTheme = clickedBtn.dataset.theme;
    const backgammonCanvas = document.getElementById('backgammonBoard');
    if (!backgammonCanvas) return;
    const root = document.documentElement;
    let newColors;
    if (selectedTheme === 'light') {
        newColors = {
            '--color-bg': '#EAEAEA',
            '--color-light': '#FFFFFF',
            '--color-medium': '#CCCCCC',
            '--color-dark': '#666666',
            '--color-text': '#333333',
            '--color-accent': '#000000',
            '--color-error': '#CC0000',
        };
        backgammonCanvas.classList.remove('dark-mode-canvas');
    } else {
        newColors = {
            '--color-bg': '#333333',
            '--color-light': '#151515',
            '--color-medium': '#444444',
            '--color-dark': '#B3B3B3',
            '--color-text': '#EAEAEA',
            '--color-accent': '#FFFFFF',
            '--color-error': '#FF5555',
        };
        backgammonCanvas.classList.add('dark-mode-canvas');
    }
    for (const [key, value] of Object.entries(newColors)) {
        root.style.setProperty(key, value);
    }
    setThemeButtonsDisabled(selectedTheme);
    try {
        localStorage.setItem(THEME_KEY, selectedTheme);
    } catch (e) {}
    updateColorButtonLabels(selectedTheme);
    invertCheckerColor();
    updateDiceColors();
}

function applySavedTheme() {
    let savedTheme;
    try {
        savedTheme = localStorage.getItem(THEME_KEY);
    } catch (e) {
        savedTheme = null;
    }
    if (!savedTheme) return;
    const root = document.documentElement;
    const backgammonCanvas = document.getElementById('backgammonBoard');
    let newColors;
    if (savedTheme === 'dark') {
        newColors = {
            '--color-bg': '#333333',
            '--color-light': '#151515',
            '--color-medium': '#444444',
            '--color-dark': '#B3B3B3',
            '--color-text': '#EAEAEA',
            '--color-accent': '#FFFFFF',
        };
        backgammonCanvas?.classList.add('dark-mode-canvas');
    } else {
        newColors = {
            '--color-bg': '#EAEAEA',
            '--color-light': '#FFFFFF',
            '--color-medium': '#CCCCCC',
            '--color-dark': '#666666',
            '--color-text': '#333333',
            '--color-accent': '#000000',
        };
        backgammonCanvas?.classList.remove('dark-mode-canvas');
    }
    for (const [k, v] of Object.entries(newColors)) {
        root.style.setProperty(k, v);
    }
    updateColorButtonLabels(savedTheme);
    setThemeButtonsDisabled(savedTheme);
    updateDiceColors();
}
applySavedTheme();

// *****
// PLIES
// *****
let speedMode = false;
const speedmode_KEY = 'backgammonspeedmode';

function setSpeedMode(mode) {
    const speedmodeButtons = document.querySelectorAll('[data-speedmode-button]');
    speedmodeButtons.forEach(btn => {
        btn.disabled = btn.dataset.speedmode === mode;
    });
    speedMode = (mode === 'on');
}

async function SpeedMode(event) {
    const clickedBtn = event.currentTarget;
    const selectedspeedmode = clickedBtn.dataset.speedmode;
    if (selectedspeedmode === "on") {
        const confirmSpeed = await mbtAlert(AlertSpeed, 1);
        if (!confirmSpeed) {
            return;
        }
    }
    setSpeedMode(selectedspeedmode);
    try {
        localStorage.setItem(speedmode_KEY, selectedspeedmode);
    } catch (e) {}
}

function applySavedSpeedMode() {
    let savedspeedmode;
    try {
        savedspeedmode = localStorage.getItem(speedmode_KEY) || 'off';
    } catch (e) {
        savedspeedmode = 'off';
    }
    setSpeedMode(savedspeedmode);
}
applySavedSpeedMode();

// **************
// ORIENTATION
// **************
let isCounterClockwise = true;
let alternateOrientation = false;
const alternate_KEY = 'backgammonalternateorientation';

function setOrientationButtonsDisabled(clock) {
    const clockButtons = document.querySelectorAll('[data-clock-button]');
    clockButtons.forEach(btn => {
        btn.disabled = btn.dataset.clock === clock;
    });
}
const CLOCK_KEY = 'backgammonClock';

function orientation() {
    const clickedBtn = event.target;
    const selectedclock = clickedBtn.dataset.clock;
    const backgammonCanvas = document.getElementById('backgammonBoard');
    if (!backgammonCanvas) return;
    isCounterClockwise = (selectedclock === 'counter');
    backgammonCanvas.classList.toggle(
        'counter-clockwise',
        isCounterClockwise
    );
    setOrientationButtonsDisabled(selectedclock);
    try {
        localStorage.setItem(CLOCK_KEY, selectedclock);
    } catch (e) {}
    if (lastBoard) {
        updateBoard(lastBoard);
    }
}

function applySavedclock() {
    let savedclock;
    try {
        savedclock = localStorage.getItem(CLOCK_KEY) || 'counter';
    } catch (e) {
        savedclock = 'counter';
    }
    const backgammonCanvas = document.getElementById('backgammonBoard');
    if (!backgammonCanvas) return;
    isCounterClockwise = (savedclock === 'counter');
    backgammonCanvas.classList.toggle(
        'counter-clockwise',
        isCounterClockwise
    );
    setOrientationButtonsDisabled(savedclock);
    if (lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedclock();

function setAlternateOrientation(mode) {
    const alternateButtons = document.querySelectorAll('[data-alternate-button]');
    alternateButtons.forEach(btn => {
        btn.disabled = btn.dataset.alternate === mode;
    });
    alternateOrientation = (mode === 'on');
    if (!alternateOrientation) {
        let savedclockForToggle;
        try {
            savedclockForToggle = localStorage.getItem(CLOCK_KEY) || 'counter';
        } catch (e) {
            savedclockForToggle = 'counter';
        }
        isCounterClockwise = (savedclockForToggle === 'counter');
        const backgammonCanvasForToggle = document.getElementById('backgammonBoard');
        if (backgammonCanvasForToggle) {
            backgammonCanvasForToggle.classList.toggle('counter-clockwise', isCounterClockwise);
        }
        if (lastBoard) {
            updateBoard(lastBoard);
        }
    }
}

async function AlternateOrientation(event) {
    const clickedBtn = event.currentTarget;
    const selectedalternate = clickedBtn.dataset.alternate;
    setAlternateOrientation(selectedalternate);
    try {
        localStorage.setItem(alternate_KEY, selectedalternate);
    } catch (e) {}
}

function applySavedAlternateOrientation() {
    let savedalternate;
    try {
        savedalternate = localStorage.getItem(alternate_KEY) || 'off';
    } catch (e) {
        savedalternate = 'off';
    }
    setAlternateOrientation(savedalternate);
}
applySavedAlternateOrientation();

let alternateNextIsCounterClockwise = null;

function applyOrientationForNewPuzzle() {
    if (!alternateOrientation) return;
    const backgammonCanvas = document.getElementById('backgammonBoard');
    if (!backgammonCanvas) return;
    if (alternateNextIsCounterClockwise === null) {
        alternateNextIsCounterClockwise = Math.random() < 0.5;
    } else {
        alternateNextIsCounterClockwise = !alternateNextIsCounterClockwise;
    }
    isCounterClockwise = alternateNextIsCounterClockwise;
    backgammonCanvas.classList.toggle('counter-clockwise', isCounterClockwise);
    if (lastBoard) {
        updateBoard(lastBoard);
    }
}

// *****************
// CHECKER COLOR
// *****************
function setColorButtonsDisabled(color) {
    const colorButtons = document.querySelectorAll('[data-color-button]');
    colorButtons.forEach(btn => {
        btn.disabled = btn.dataset.color === color;
    });
}
const COLOR_KEY = 'backgammonColor';

function chooseColor() {
    const clickedBtn = event.target;
    const selectedColor = clickedBtn.dataset.color;
    isWhitePlayer = (selectedColor === 'white');
    if (isWhitePlayer) {
        playerColor = "#FFFFFF";
        opponentColor = "#000000";
    } else {
        playerColor = "#000000";
        opponentColor = "#FFFFFF";
    }
    setColorButtonsDisabled(selectedColor);
    try {
        localStorage.setItem(COLOR_KEY, selectedColor);
    } catch (e) {}
    if (lastBoard) {
        updateBoard(lastBoard);
    }
    updateDiceColors();
    refreshColorUnderline('cubeMatch');
    refreshPipGuessLabels();
}

function invertCheckerColor() {
    const newColor = isWhitePlayer ? 'black' : 'white';
    isWhitePlayer = (newColor === 'white');
    if (isWhitePlayer) {
        playerColor = "#FFFFFF";
        opponentColor = "#000000";
    } else {
        playerColor = "#000000";
        opponentColor = "#FFFFFF";
    }
    setColorButtonsDisabled(newColor);
    try {
        localStorage.setItem(COLOR_KEY, newColor);
    } catch (e) {}
    if (lastBoard) {
        updateBoard(lastBoard);
    }
    refreshColorUnderline('cubeMatch');
    refreshPipGuessLabels();
}

function applySavedColor() {
    let savedColor;
    try {
        savedColor = localStorage.getItem(COLOR_KEY);
    } catch (e) {
        savedColor = null;
    }
    if (!savedColor) return;
    isWhitePlayer = (savedColor === 'white');
    if (isWhitePlayer) {
        playerColor = "#FFFFFF";
        opponentColor = "#000000";
    } else {
        playerColor = "#000000";
        opponentColor = "#FFFFFF";
    }
    setColorButtonsDisabled(savedColor);
    if (lastBoard) {
        updateBoard(lastBoard);
    }
    updateDiceColors();
}
applySavedColor();

const BOARDSTYLE_KEY = 'backgammonBoardStyle';

function setBoardStyleButtonsDisabled(style) {
    const boardStyleButtons = document.querySelectorAll('[data-boardstyle-button]');
    boardStyleButtons.forEach(btn => {
        btn.disabled = btn.dataset.boardstyle === style;
    });
}

function applyBoardStyle(style) {
    boardStyle = style;
    setBoardStyleButtonsDisabled(style);
    if (previewBoard) {
        drawBoardWithHighlight();
    }
}

async function chooseBoardStyle(event) {
    const clickedBtn = event.currentTarget;
    const selectedStyle = clickedBtn.dataset.boardstyle;
    const styleDef = BOARD_STYLES[selectedStyle];
    if (!styleDef) return;
    if (!styleDef.available) {
        await mbtAlert(AlertBoardSoon, 0);
        return;
    }
    applyBoardStyle(selectedStyle);
    try {
        localStorage.setItem(BOARDSTYLE_KEY, selectedStyle);
    } catch (e) {}
}

function applySavedBoardStyle() {
    let savedStyle;
    try {
        savedStyle = localStorage.getItem(BOARDSTYLE_KEY) || 'classic';
    } catch (e) {
        savedStyle = 'classic';
    }
    if (!BOARD_STYLES[savedStyle] || !BOARD_STYLES[savedStyle].available) {
        savedStyle = 'classic';
    }
    applyBoardStyle(savedStyle);
}
applySavedBoardStyle();

function getUnderlinedName(name, color) {
    if (color !== "#000000") return name;
    return `<span style="text-decoration:underline;">${name.charAt(0)}</span>${name.slice(1)}`;
}

function refreshColorUnderline(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    let html = el.innerHTML;
    html = html.replace(/<span style="text-decoration:underline;">G<\/span>NUbg/, "GNUbg");
    if (opponentColor === "#000000") {
        html = html.replace("GNUbg", `<span style="text-decoration:underline;">G</span>NUbg`);
    }
    const meFirstChar = TextMe.charAt(0);
    const meRest = TextMe.slice(1);
    const underlinedMePattern = new RegExp(`<span style="text-decoration:underline;">${meFirstChar}</span>${meRest}`);
    html = html.replace(underlinedMePattern, TextMe);
    if (playerColor === "#000000") {
        html = html.replace(TextMe, `<span style="text-decoration:underline;">${meFirstChar}</span>${meRest}`);
    }
    el.innerHTML = html;
}

function updateDiceColors() {
    const root = document.documentElement;
    let currentTheme;
    try {
        currentTheme = localStorage.getItem(THEME_KEY) || 'light';
    } catch (e) {
        currentTheme = 'light';
    }
    if (currentTheme === 'light') {
        if (isWhitePlayer) {
            root.style.setProperty('--dice-bg', '#FFFFFF');
            root.style.setProperty('--dice-color', '#000000');
        } else {
            root.style.setProperty('--dice-bg', '#000000');
            root.style.setProperty('--dice-color', '#FFFFFF');
        }
    } else {
        if (isWhitePlayer) {
            root.style.setProperty('--dice-bg', '#000000');
            root.style.setProperty('--dice-color', '#FFFFFF');
        } else {
            root.style.setProperty('--dice-bg', '#FFFFFF');
            root.style.setProperty('--dice-color', '#000000');
        }
    }
}

function showOpponentDiceColor() {
    const root = document.documentElement;
    let currentTheme;
    try {
        currentTheme = localStorage.getItem(THEME_KEY) || 'light';
    } catch (e) {
        currentTheme = 'light';
    }
    if (currentTheme === 'light') {
        if (isWhitePlayer) {
            root.style.setProperty('--dice-bg', '#000000');
            root.style.setProperty('--dice-color', '#FFFFFF');
        } else {
            root.style.setProperty('--dice-bg', '#FFFFFF');
            root.style.setProperty('--dice-color', '#000000');
        }
    } else {
        if (isWhitePlayer) {
            root.style.setProperty('--dice-bg', '#FFFFFF');
            root.style.setProperty('--dice-color', '#000000');
        } else {
            root.style.setProperty('--dice-bg', '#000000');
            root.style.setProperty('--dice-color', '#FFFFFF');
        }
    }
}

// ***************************
// Hint détaillée Checkerplay
// ***************************
let showprobas = 0;
const showprob_KEY = 'backgammonshowprob';

function setshowproba(showprob) {
    const showprobButtons = document.querySelectorAll('[data-showprob-button]');
    showprobButtons.forEach(btn => {
        btn.disabled = btn.dataset.showprob === showprob;
    });
    const touchHideElements = document.querySelectorAll('.touchhide');
    const touchShowElements = document.querySelectorAll('.touchshow');
    if (showprob === 'pshow') {
        showprobas = 2;
    } else if (showprob === 'pshowe') {
        showprobas = 1;
    } else {
        showprobas = 0;
    }
}

function showproba(event) {
    const clickedBtn = event.currentTarget;
    const selectedshowprob = clickedBtn.dataset.showprob;
    setshowproba(selectedshowprob);
    try {
        localStorage.setItem(showprob_KEY, selectedshowprob);
    } catch (e) {}
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}

function applySavedshowprob() {
    let savedshowprob;
    try {
        savedshowprob = localStorage.getItem(showprob_KEY) || 'phide';
    } catch (e) {
        savedshowprob = 'phide';
    }
    setshowproba(savedshowprob);
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedshowprob();

// *******************
// Hint détaillée Cube
// *******************
let showprobascube = 0;
const showprobcube_KEY = 'backgammonshowprobcube';

function setshowprobacube(showprobcube) {
    const showprobcubeButtons = document.querySelectorAll('[data-showprobcube-button]');
    showprobcubeButtons.forEach(btn => {
        btn.disabled = btn.dataset.showprobcube === showprobcube;
    });
    if (showprobcube === 'pcshow') {
        showprobascube = 2;
    } else if (showprobcube === 'pcshowe') {
        showprobascube = 1;
    } else {
        showprobascube = 0;
    }
}

function showprobacube(event) {
    const clickedBtn = event.currentTarget;
    const selectedshowprobcube = clickedBtn.dataset.showprobcube;
    setshowprobacube(selectedshowprobcube);
    try {
        localStorage.setItem(showprobcube_KEY, selectedshowprobcube);
    } catch (e) {}
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}

function applySavedshowprobcube() {
    let savedshowprobcube;
    try {
        savedshowprobcube = localStorage.getItem(showprobcube_KEY) || 'pcshowe';
    } catch (e) {
        savedshowprobcube = 'pcshowe';
    }
    setshowprobacube(savedshowprobcube);
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedshowprobcube();

// *******************
// Taille Police Clavier
// *******************
let keyboardfontsizes;
try {
    keyboardfontsizes = localStorage.getItem('backgammonkeyboardsize') === 'fontbigger';
} catch (e) {
    keyboardfontsizes = false;
}
const keyboardsize_KEY = 'backgammonkeyboardsize';

function setkeyboardfontsize(keyboardsize) {
    const keyboardsizeButtons = document.querySelectorAll('[data-keyboardsize-button]');
    keyboardsizeButtons.forEach(btn => {
        btn.disabled = btn.dataset.keyboardsize === keyboardsize;
    });
    const touchHideElements = document.querySelectorAll('.touchhide');
    const touchShowElements = document.querySelectorAll('.touchshow');

    if (keyboardsize === 'fontbigger') {
        keyboardfontsizes = true;
        document.body.classList.add('kbd-bigger');
    } else {
        keyboardfontsizes = false;
        document.body.classList.remove('kbd-bigger');
    }
}

function keyboardfontsize(event) {
    const clickedBtn = event.currentTarget;
    const selectedkeyboardsize = clickedBtn.dataset.keyboardsize;
    keyboardfontsizes = (selectedkeyboardsize === 'fontbigger');
    setkeyboardfontsize(selectedkeyboardsize);
    try {
        localStorage.setItem(keyboardsize_KEY, selectedkeyboardsize);
    } catch (e) {}
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}

function applySavedkeyboardsize() {
    let savedkeyboardsize;
    try {
        savedkeyboardsize = localStorage.getItem(keyboardsize_KEY) || 'fontnormal';
    } catch (e) {
        savedkeyboardsize = 'fontnormal';
    }
    keyboardfontsizes = (savedkeyboardsize === 'fontbigger');
    setkeyboardfontsize(savedkeyboardsize);
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedkeyboardsize();

// ****************
// Masquer Clavier
// ****************
let showkeyboard = false;
const showkey_KEY = 'backgammonshowkey';

function setshowkeyboard(showkey) {
    const showkeyButtons = document.querySelectorAll('[data-showkey-button]');
    showkeyButtons.forEach(btn => {
        btn.disabled = btn.dataset.showkey === showkey;
    });
    const touchHideElements = document.querySelectorAll('.touchhide');
    const touchShowElements = document.querySelectorAll('.touchshow');
    if (showkey === 'sshow') {
        touchHideElements.forEach(el => el.style.display = 'flex');
        touchShowElements.forEach(el => el.style.display = 'none');
    } else {
        touchHideElements.forEach(el => el.style.display = 'none');
        touchShowElements.forEach(el => el.style.display = 'block');
    }
}

function showkeyornot() {
    const clickedBtn = event.currentTarget;
    const selectedshowkey = clickedBtn.dataset.showkey;
    showkeyboard = (selectedshowkey === 'sshow');
    setshowkeyboard(selectedshowkey);
    try {
        localStorage.setItem(showkey_KEY, selectedshowkey);
    } catch (e) {}
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}

function applySavedshowkey() {
    let savedshowkey;
    try {
        savedshowkey = localStorage.getItem(showkey_KEY) || 'sshow';
    } catch (e) {
        savedshowkey = 'sshow';
    }
    showkeyboard = (savedshowkey === 'sshow');
    setshowkeyboard(savedshowkey);
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedshowkey();

// ****************
// Masquer Classification
// ****************
let showclassboard = false;
const showclass_KEY = 'backgammonshowclass';

function setshowclassboard(showclass) {
    const showclassButtons = document.querySelectorAll('[data-showclass-button]');
    showclassButtons.forEach(btn => {
        btn.disabled = btn.dataset.showclass === showclass;
    });
    const touchHideElements = document.querySelectorAll('.touchhide');
    const touchShowElements = document.querySelectorAll('.touchshow');
    if (showclass === 'scshow') {
        showclassboard = true;
    } else {
        showclassboard = false;
    }
}

function showclassornot() {
    const clickedBtn = event.currentTarget;
    const selectedshowclass = clickedBtn.dataset.showclass;
    showclassboard = (selectedshowclass === 'scshow');
    setshowclassboard(selectedshowclass);
    try {
        localStorage.setItem(showclass_KEY, selectedshowclass);
    } catch (e) {}
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}

function applySavedshowclass() {
    let savedshowclass;
    try {
        savedshowclass = localStorage.getItem(showclass_KEY) || 'scshow';
    } catch (e) {
        savedshowclass = 'scshow';
    }
    showclassboard = (savedshowclass === 'scshow');
    setshowclassboard(savedshowclass);
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedshowclass();

// ****************
// Back / Nack
// ****************
let backnackmode = false;
const backnack_KEY = 'backgammonbacknack';

function resetInterface() {
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
    document.getElementById('run_anwser').innerHTML = TextWelc;
    document.getElementById('cube_anwser').innerHTML = TextWelc;
    document.getElementById('run_simulation').disabled = false;
    document.getElementById('run_simulationcube').disabled = false;
    document.getElementById('gamelist').disabled = true;
    document.getElementById('gamelistcube').disabled = true;
    document.getElementById('hintslist').disabled = true;
    document.getElementById('hintslistcube').disabled = true;
    hideAllDiceDots();
    document.querySelector('#dice1cube i').textContent = '64';
    document.getElementById("cubeMatch").innerHTML = getUnderlinedName("GNUbg", opponentColor) + " 0 - 0 " + getUnderlinedName(TextMe, playerColor) + " [0]";
    document.getElementById('btncube1').classList.remove('selected');
    document.getElementById('btncube2').classList.remove('selected');
    document.getElementById('hintsListModal').style.display = 'none';
    document.getElementById('gameListModal').style.display = 'none';
    setSubmitButtonState(true);
    document.getElementById('btncube1').disabled = true;
    document.getElementById('btncube2').disabled = true;
    boardReadyForInput = false;
    moveDraft.from = null;
    moveDraft.moves = [];
    updateCommandText();
}

function setbacknack(backnackval) {
    const backnackButtons = document.querySelectorAll('[data-backnack-button]');
    backnackButtons.forEach(btn => {
        btn.disabled = btn.dataset.backnack === backnackval;
    });
    if (backnackval === 'nack') {
        backnackmode = true;
    } else {
        backnackmode = false;
    }
    const logo = document.getElementById('logo');
    if (logo) {
        if (backnackmode) {
            logo.innerHTML = '<span class="first-bold">M</span>inimalist <span class="first-bold"><span class="strikethrough-diagonal">B</span>N</span>ackgammon <span class="first-bold">T</span>rainer';
        } else {
            logo.innerHTML = '<span class="first-bold">M</span>inimalist <span class="first-bold">B</span>ackgammon <span class="first-bold">T</span>rainer';
        }
    }
}

function backnack(event) {
    const clickedBtn = event.currentTarget;
    const selectedbacknack = clickedBtn.dataset.backnack;
    backnackmode = (selectedbacknack === 'nack');
    setbacknack(selectedbacknack);
    try {
        localStorage.setItem(backnack_KEY, selectedbacknack);
    } catch (e) {}
    if (backnackmode) {
        sequenceCommand("set variation nackgammon", SequenceTimeMove);
        sequenceCommand("new session", SequenceTimeMove);
    } else {
        sequenceCommand("set variation standard", SequenceTimeMove);
        sequenceCommand("new session", SequenceTimeMove);
    }
    if (window.gnuReady) {
        resetInterface();
    }
}

function applySavedbacknack() {
    let savedbacknack;
    try {
        savedbacknack = localStorage.getItem(backnack_KEY) || 'back';
    } catch (e) {
        savedbacknack = 'back';
    }
    backnackmode = (savedbacknack === 'nack');
    setbacknack(savedbacknack);
    if (typeof lastBoard !== 'undefined' && lastBoard) {
        updateBoard(lastBoard);
    }
}
applySavedbacknack();

// ****************
// fleches des hints
// ****************
let showHintArrowsSetting = true;
const showhintarrows_KEY = 'backgammonshowhintarrows';

function setShowHintArrows(value) {
    const showHintArrowsButtons = document.querySelectorAll('[data-showhintarrows-button]');
    showHintArrowsButtons.forEach(btn => {
        btn.disabled = btn.dataset.showhintarrows === value;
    });
    showHintArrowsSetting = (value !== 'off');
    if (!showHintArrowsSetting && activeHintArrowMoves) {
        activeHintArrowMoves = null;
        drawBoardWithHighlight();
    }
}

async function showHintArrowsOrNot(event) {
    const clickedBtn = event.currentTarget;
    const selectedValue = clickedBtn.dataset.showhintarrows;
    setShowHintArrows(selectedValue);
    try {
        localStorage.setItem(showhintarrows_KEY, selectedValue);
    } catch (e) {}
}

function applySavedShowHintArrows() {
    let savedValue;
    try {
        savedValue = localStorage.getItem(showhintarrows_KEY) || 'on';
    } catch (e) {
        savedValue = 'on';
    }
    setShowHintArrows(savedValue);
}
applySavedShowHintArrows();

// ****************
// mode de deplacement des pions
// ****************
let checkerMoveMode = '1click';
const checkermovemode_KEY = 'backgammoncheckermovemode';

function setCheckerMoveMode(value) {
    const checkerMoveModeButtons = document.querySelectorAll('[data-checkermovemode-button]');
    checkerMoveModeButtons.forEach(btn => {
        btn.disabled = btn.dataset.checkermovemode === value;
    });
    checkerMoveMode = value;
}

async function checkerMoveModeOrNot(event) {
    const clickedBtn = event.currentTarget;
    const selectedValue = clickedBtn.dataset.checkermovemode;
    setCheckerMoveMode(selectedValue);
    try {
        localStorage.setItem(checkermovemode_KEY, selectedValue);
    } catch (e) {}
}

function applySavedCheckerMoveMode() {
    let savedValue;
    try {
        savedValue = localStorage.getItem(checkermovemode_KEY);
        if (!savedValue) {
            const hasExistingGameData = !!localStorage.getItem('backgammonRankStats');
            savedValue = hasExistingGameData ? '2click' : '1click';
            localStorage.setItem(checkermovemode_KEY, savedValue);
        }
    } catch (e) {
        savedValue = '1click';
    }
    setCheckerMoveMode(savedValue);
}
applySavedCheckerMoveMode();

// ****************
// Guess the pip
// ****************
let showPipGuess = false;
let pipGuessMode = 'off';
let pipGuessRelative = false;
const showpip_KEY = 'backgammonshowpip';

function setshowPipGuess(showpip) {
    const showpipButtons = document.querySelectorAll('[data-showpip-button]');
    showpipButtons.forEach(btn => {
        btn.disabled = btn.dataset.showpip === showpip;
    });
    pipGuessMode = showpip;
    showPipGuess = (showpip !== 'off');
    pipGuessRelative = (showpip === 'relative');
}

function refreshPipGuessLabels() {
    const gnubgLabel = document.getElementById('pip-guess-gnubg-label');
    const meLabel = document.getElementById('pip-guess-me-label');
    if (gnubgLabel) gnubgLabel.innerHTML = getUnderlinedName("GNUbg", opponentColor);
    if (meLabel) meLabel.innerHTML = getUnderlinedName(TextMe, playerColor);
    const gnubgLabelRel = document.getElementById('pip-guess-gnubg-label-relative');
    const meLabelRel = document.getElementById('pip-guess-me-label-relative');
    if (gnubgLabelRel) gnubgLabelRel.innerHTML = getUnderlinedName("GNUbg", opponentColor);
    if (meLabelRel) meLabelRel.innerHTML = getUnderlinedName(TextMe, playerColor);
}

async function showpipornot(event) {
    const clickedBtn = event.currentTarget;
    const selectedshowpip = clickedBtn.dataset.showpip;
    if (selectedshowpip === 'off' && typeof gainGuessMode !== 'undefined' && gainGuessMode === 'off') {
        await mbtAlert(AlertPipGainBothOff, 0);
        return;
    }
    setshowPipGuess(selectedshowpip);
    try {
        localStorage.setItem(showpip_KEY, selectedshowpip);
    } catch (e) {}
}

function applySavedshowpip() {
    let savedshowpip;
    try {
        savedshowpip = localStorage.getItem(showpip_KEY) || 'pips';
    } catch (e) {
        savedshowpip = 'pips';
    }
    setshowPipGuess(savedshowpip);
}
applySavedshowpip();

let pipGainInMix = true;
const pipgainmix_KEY = 'backgammonpipgainmix';

function setPipGainInMix(value) {
    const pipgainmixButtons = document.querySelectorAll('[data-pipgainmix-button]');
    pipgainmixButtons.forEach(btn => {
        btn.disabled = btn.dataset.pipgainmix === value;
    });
    pipGainInMix = (value !== 'off');
}

async function pipGainInMixOrNot(event) {
    const clickedBtn = event.currentTarget;
    const selectedValue = clickedBtn.dataset.pipgainmix;
    setPipGainInMix(selectedValue);
    try {
        localStorage.setItem(pipgainmix_KEY, selectedValue);
    } catch (e) {}
}

function applySavedPipGainInMix() {
    let savedValue;
    try {
        savedValue = localStorage.getItem(pipgainmix_KEY) || 'on';
    } catch (e) {
        savedValue = 'on';
    }
    setPipGainInMix(savedValue);
}
applySavedPipGainInMix();

async function getRealPipCounts() {
    await sequenceCommand("copy", SequenceTime);
    const output = lastCommandOutput;
    const pipCountsRaw = (output.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
    const match = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
    if (!match) return null;
    return {
        gnubg: parseInt(match[1], 10),
        me: parseInt(match[2], 10)
    };
}

let pipActiveField = 'gnubg';

function selectPipField(field) {
    pipActiveField = field;
    document.getElementById('pip-input-gnubg').classList.toggle('pip-active', field === 'gnubg');
    document.getElementById('pip-input-me').classList.toggle('pip-active', field === 'me');
}

function switchPipField() {
    selectPipField(pipActiveField === 'gnubg' ? 'me' : 'gnubg');
}

function pipKeyPress(key) {
    let targetId;
    if (pipActiveField === 'gnubg') targetId = 'pip-input-gnubg';
    else if (pipActiveField === 'me') targetId = 'pip-input-me';
    else targetId = 'pip-input-relative';
    const input = document.getElementById(targetId);
    if (key === 'clear') {
        input.value = input.value.slice(0, -1);
    } else {
        const digitsOnly = input.value.replace(/^[+-]/, '');
        if (digitsOnly.length >= 3) return;
        input.value += key;
    }
}

function setPipRelativeSign(sign) {
    const input = document.getElementById('pip-input-relative');
    if (!input) return;
    const digitsOnly = input.value.replace(/^[+-]/, '');
    input.value = sign + digitsOnly;
}

function updatePipFillerRows() {
    const pipRowVisible = document.getElementById('pip-guess-keys-row-1').style.display !== 'none';
    const gainRowVisible = document.getElementById('gain-choice-row').style.display !== 'none';
    let neededFillers = 3;
    if (pipRowVisible) {
        neededFillers = 0;
    } else if (gainRowVisible) {
        neededFillers = (gainGuessMode === 'full') ? 1 : 2;
    }
    for (let i = 1; i <= 3; i++) {
        document.getElementById('pip-filler-row-' + i).style.display = (i <= neededFillers) ? 'flex' : 'none';
    }
}

function showPipGuessRow() {
    document.getElementById('pipModeLabel').textContent = pipGuessRelative ? LabelRelativePip : LabelPip;
    ensurePipUtilityRowReady();
    document.getElementById('result_pip').style.display = 'flex';
    document.getElementById('virtual-keyboardpip').style.display = 'block';
    document.getElementById('pip-rest-label').style.display = 'none';
    enablePipKeyboardButtons();
    document.getElementById('hintslist').disabled = true;
    if (IsItCube === 1) {
        document.getElementById('virtual-keyboardcube').style.display = 'none';
        document.getElementById('result_textcube').style.display = 'none';
    }
    if (IsItPip === 1) {
        document.getElementById('result_text').style.display = 'none';
    }
    document.getElementById('gain-guess-label').style.display = 'none';
    document.getElementById('gain-choice-row').style.display = 'none';
    document.getElementById('gain-guess-switch-row').style.display = 'none';
    document.getElementById('gain-submit').style.display = 'none';
    ['pip-guess-keys-row-1', 'pip-guess-keys-row-2', 'pip-guess-backspace-row'].forEach(id => {
        document.getElementById(id).style.display = 'flex';
    });
    document.getElementById('pip-submit').style.display = 'inline-block';
    document.getElementById('btncube1').disabled = true;
    document.getElementById('btncube2').disabled = true;
    if (pipGuessRelative) {
        document.getElementById('pip-input-relative').value = '';
        pipActiveField = 'relative';
        document.getElementById('pip-switch-btn').style.display = 'none';
        document.getElementById('pip-plus-btn').style.display = 'inline-block';
        document.getElementById('pip-minus-btn').style.display = 'inline-block';
        document.getElementById('pip-guess-inline-row').style.display = 'none';
        document.getElementById('pip-guess-inline-row-relative').style.display = 'inline';
    } else {
        document.getElementById('pip-input-gnubg').value = '';
        document.getElementById('pip-input-me').value = '';
        selectPipField('gnubg');
        document.getElementById('pip-switch-btn').style.display = 'inline-block';
        document.getElementById('pip-plus-btn').style.display = 'none';
        document.getElementById('pip-minus-btn').style.display = 'none';
        document.getElementById('pip-guess-inline-row-relative').style.display = 'none';
        document.getElementById('pip-guess-inline-row').style.display = 'inline';
    }
    updatePipFillerRows();
    refreshPipGuessLabels();
}

function hidePipGuessRow(keepKeypadVisible) {
    document.getElementById('result_pip').style.display = 'none';
    const stillWaitingForPlay = (IsItPip === 1) || gainGuessPending || cubeDecisionPending;
    if (!stillWaitingForPlay) {
        document.getElementById('virtual-keyboardpip').style.display = 'none';
    }
    if (IsItCube === 1) {
        document.getElementById('result_textcube').style.display = 'flex';
        if (!stillWaitingForPlay) {
            document.getElementById('virtual-keyboardcube').style.display = 'block';
        }
    }
    if (IsItPip === 1) {
        document.getElementById('result_text').style.display = 'flex';
    }
    if (!keepKeypadVisible) {
        ['pip-guess-keys-row-1', 'pip-guess-keys-row-2', 'pip-guess-backspace-row'].forEach(id => {
            document.getElementById(id).style.display = 'none';
        });
        document.getElementById('pip-submit').style.display = 'none';
    }
    if (!stillWaitingForPlay) {
        document.getElementById('cube-decision-row').style.display = 'flex';
    }
    document.getElementById('pip-guess-inline-row').style.display = 'none';
    document.getElementById('pip-guess-inline-row-relative').style.display = 'none';
    updatePipFillerRows();
    refreshPipGuessLabels();
}

function revealCubeDecisionNow() {
    document.getElementById('virtual-keyboardpip').style.display = 'none';
    document.getElementById('virtual-keyboardcube').style.display = 'block';
    document.getElementById('cube-decision-row').style.display = 'flex';
    document.getElementById('btncube1').disabled = false;
    document.getElementById('btncube2').disabled = false;
    const cubeUtilityRow = document.getElementById('cube-utility-row');
    const matchSelectorBtn = document.getElementById('single-match-selector');
    cubeUtilityRow.insertBefore(matchSelectorBtn, document.getElementById('gamelistcube'));
    updateMatchLengthButton(matchSelectorBtn);
}

function getModeAnswerSpan() {
    return (IsItCube === 1) ? document.getElementById('cube_anwser') : document.getElementById('run_anwser');
}

function disablePipKeyboardButtons() {
    document.querySelectorAll('#pip-guess-keys-row-1 button, #pip-guess-keys-row-2 button, #pip-guess-backspace-row button').forEach(btn => {
        btn.disabled = true;
    });
    document.getElementById('pip-submit').disabled = true;
}

function enablePipKeyboardButtons() {
    document.querySelectorAll('#pip-guess-keys-row-1 button, #pip-guess-keys-row-2 button, #pip-guess-backspace-row button').forEach(btn => {
        btn.disabled = false;
    });
    document.getElementById('pip-submit').disabled = false;
}

function disableGainKeyboardButtons() {
    document.querySelectorAll('#gain-choice-row button, #gain-guess-switch-row button').forEach(btn => {
        btn.disabled = true;
    });
    document.getElementById('gain-submit').disabled = true;
}

function enableGainKeyboardButtons() {
    document.querySelectorAll('#gain-choice-row button, #gain-guess-switch-row button').forEach(btn => {
        btn.disabled = false;
    });
    document.getElementById('gain-submit').disabled = false;
}

async function submitPipGuess() {
    if (pipGuessRelative) {
        const rawValue = document.getElementById('pip-input-relative').value;
        if (!/^[+-]/.test(rawValue)) {
            await mbtAlert(AlertPipSignMissing, 0);
            return;
        }
        const guessRelative = parseInt(rawValue, 10);
        if (isNaN(guessRelative)) {
            await mbtAlert(AlertPipEmpty, 0);
            return;
        }
        const real = await getRealPipCounts();
        if (!real) return;

        const realRelative = real.me - real.gnubg;
        const relativeDiff = guessRelative - realRelative;
        const relativeGap = Math.abs(relativeDiff);
        const relativeCorrect = (relativeGap === 0);
        const relativeAccuracy = computePipAccuracy(relativeGap, Math.abs(realRelative), 1);
        recordRelativePipStat(relativeCorrect, relativeGap, relativeAccuracy, relativeDiff);

        const realRelativeStr = (realRelative >= 0 ? '+' + realRelative : realRelative);

        const relativeAnwserSpan = getModeAnswerSpan();
        relativeAnwserSpan.innerHTML =
            TextPipResultRelative + realRelativeStr + " (" + relativeGap + ")";

        const contentElement2 = document.getElementById('gameListContent');
        if (contentElement2 && window.lastGameListAlertContent !== undefined) {
            const revealedPipLine = "PIP. " + getUnderlinedName("GNUbg", opponentColor) + " " + real.gnubg + " / " + getUnderlinedName(TextMe, playerColor) + " " + real.me;
            const copyButtons = (IsItCube === 1) ?
                "<button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>" :
                "<button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>";
            contentElement2.innerHTML = revealedPipLine + "<br/>_____________<br/><br/>" + window.lastGameListAlertContent + "<br/>" + copyButtons;
        }

        const isMixCubeTurnRel = (IsItMix === 1 && IsItCube === 1);
        const needsPlayClickRel = (IsItPip === 1) || isMixCubeTurnRel;
        if (needsPlayClickRel) {
            if (gainGuessMode !== 'off') {
                gainGuessPending = true;
            } else if (isMixCubeTurnRel) {
                cubeDecisionPending = true;
            }
        }
        hidePipGuessRow(needsPlayClickRel);
        document.getElementById('command_text').value = '';
        if (needsPlayClickRel) {
            disablePipKeyboardButtons();
        } else {
            document.getElementById('btncube1').disabled = false;
            document.getElementById('btncube2').disabled = false;
        }
        return;
    }

    const guessGnubg = parseInt(document.getElementById('pip-input-gnubg').value, 10);
    const guessMe = parseInt(document.getElementById('pip-input-me').value, 10);
    if (isNaN(guessGnubg) || isNaN(guessMe)) {
        await mbtAlert(AlertPipEmpty, 0);
        return;
    }
    const real = await getRealPipCounts();
    if (!real) return;

    const gnubgGap = Math.abs(guessGnubg - real.gnubg);
    const meGap = Math.abs(guessMe - real.me);
    const gnubgCorrect = (gnubgGap === 0);
    const meCorrect = (meGap === 0);

    const gnubgAccuracy = computePipAccuracy(gnubgGap, real.gnubg);
    const meAccuracy = computePipAccuracy(meGap, real.me);
    const gnubgDiff = guessGnubg - real.gnubg;
    const meDiff = guessMe - real.me;
    recordPipStat(gnubgCorrect, meCorrect, gnubgGap, meGap, gnubgAccuracy, meAccuracy, gnubgDiff, meDiff);

    const gnubgDiffStr = (gnubgDiff >= 0 ? '+' + gnubgDiff : gnubgDiff);
    const meDiffStr = (meDiff >= 0 ? '+' + meDiff : meDiff);

    const pipsAnwserSpan = getModeAnswerSpan();
    pipsAnwserSpan.innerHTML =
        TextPipResultGnubg + real.gnubg + " (" + gnubgDiffStr + ")" +
        TextPipResultSeparator +
        TextPipResultMe + real.me + " (" + meDiffStr + ")";

    const contentElement2 = document.getElementById('gameListContent');
    if (contentElement2 && window.lastGameListAlertContent !== undefined) {
        const revealedPipLine = "PIP. " + getUnderlinedName("GNUbg", opponentColor) + " " + real.gnubg + " / " + getUnderlinedName(TextMe, playerColor) + " " + real.me;
        const copyButtonsPips = (IsItCube === 1) ?
            "<button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>" :
            "<button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>";
        contentElement2.innerHTML = revealedPipLine + "<br/>_____________<br/><br/>" + window.lastGameListAlertContent + "<br/>" + copyButtonsPips;
    }

    const isMixCubeTurn = (IsItMix === 1 && IsItCube === 1);
    const needsPlayClick = (IsItPip === 1) || isMixCubeTurn;
    if (needsPlayClick) {
        if (gainGuessMode !== 'off') {
            gainGuessPending = true;
        } else if (isMixCubeTurn) {
            cubeDecisionPending = true;
        }
    }
    hidePipGuessRow(needsPlayClick);
    document.getElementById('command_text').value = '';
    if (needsPlayClick) {
        disablePipKeyboardButtons();
    } else {
        document.getElementById('btncube1').disabled = false;
        document.getElementById('btncube2').disabled = false;
    }
}

// ****************
// Guess the win%
// ****************
let gainGuessMode = 'simple';
const showgain_KEY = 'backgammonshowgain';

function setshowGain(showgain) {
    const showgainButtons = document.querySelectorAll('[data-showgain-button]');
    showgainButtons.forEach(btn => {
        btn.disabled = btn.dataset.showgain === showgain;
    });
    gainGuessMode = showgain;
}

async function showgainornot(event) {
    const clickedBtn = event.currentTarget;
    const selectedshowgain = clickedBtn.dataset.showgain;
    if (selectedshowgain === 'off' && typeof pipGuessMode !== 'undefined' && pipGuessMode === 'off') {
        await mbtAlert(AlertPipGainBothOff, 0);
        return;
    }
    setshowGain(selectedshowgain);
    try {
        localStorage.setItem(showgain_KEY, selectedshowgain);
    } catch (e) {}
}

function applySavedshowgain() {
    let savedshowgain;
    try {
        savedshowgain = localStorage.getItem(showgain_KEY) || 'simple';
    } catch (e) {
        savedshowgain = 'simple';
    }
    setshowGain(savedshowgain);
}
applySavedshowgain();

let gainActiveField = 'win';
let gainSelections = {
    win: null,
    gammon: null,
    backgammon: null
};

function getGainFieldsOrder() {
    return (gainGuessMode === 'full') ? ['win', 'gammon', 'backgammon'] : ['win'];
}

function selectGainField(field) {
    gainActiveField = field;
    document.getElementById('gain-input-win').classList.toggle('pip-active', field === 'win');
    document.getElementById('gain-input-gammon').classList.toggle('pip-active', field === 'gammon');
    document.getElementById('gain-input-backgammon').classList.toggle('pip-active', field === 'backgammon');
    updateGainButtonLabels();
}

function switchGainField() {
    const order = getGainFieldsOrder();
    const currentIndex = order.indexOf(gainActiveField);
    selectGainField(order[(currentIndex + 1) % order.length]);
}

function gainKeyPress(bucketIndex) {
    gainSelections[gainActiveField] = bucketIndex;
    document.getElementById('gain-input-' + gainActiveField).value = getGainBucketLabels(gainActiveField)[bucketIndex];
}

function showGainGuessRow() {
    document.getElementById('pipModeLabel').textContent = LabelGain;
    ensurePipUtilityRowReady();
    document.getElementById('result_pip').style.display = 'flex';
    document.getElementById('virtual-keyboardpip').style.display = 'block';
    document.getElementById('pip-rest-label').style.display = 'none';
    enableGainKeyboardButtons();
    document.getElementById('hintslist').disabled = true;
    if (IsItCube === 1) {
        document.getElementById('virtual-keyboardcube').style.display = 'none';
        document.getElementById('result_textcube').style.display = 'none';
    }
    if (IsItPip === 1) {
        document.getElementById('result_text').style.display = 'none';
    }
    document.getElementById('pip-guess-inline-row').style.display = 'none';
    document.getElementById('pip-guess-inline-row-relative').style.display = 'none';
    ['pip-guess-keys-row-1', 'pip-guess-keys-row-2', 'pip-guess-backspace-row'].forEach(id => {
        document.getElementById(id).style.display = 'none';
    });
    document.getElementById('pip-submit').style.display = 'none';
    document.getElementById('gain-guess-label').style.display = 'inline';
    document.getElementById('gain-choice-row').style.display = 'flex';
    document.getElementById('gain-submit').style.display = 'inline-block';
    gainSelections = {
        win: null,
        gammon: null,
        backgammon: null
    };
    document.getElementById('gain-input-win').value = '';
    document.getElementById('gain-input-gammon').value = '';
    document.getElementById('gain-input-backgammon').value = '';
    const isFull = (gainGuessMode === 'full');
    document.getElementById('gain-gammon-field').style.display = isFull ? 'inline' : 'none';
    document.getElementById('gain-backgammon-field').style.display = isFull ? 'inline' : 'none';
    selectGainField('win');
    document.getElementById('gain-guess-switch-row').style.display = isFull ? 'flex' : 'none';
    updatePipFillerRows();
}

function hideGainGuessRow(keepKeypadVisible) {
    document.getElementById('gain-guess-label').style.display = 'none';
    if (!keepKeypadVisible) {
        document.getElementById('gain-choice-row').style.display = 'none';
        document.getElementById('gain-guess-switch-row').style.display = 'none';
        document.getElementById('gain-submit').style.display = 'none';
    }
    document.getElementById('result_pip').style.display = 'none';
    const stillWaitingForPlay = (IsItPip === 1) || cubeDecisionPending;
    if (!stillWaitingForPlay) {
        document.getElementById('virtual-keyboardpip').style.display = 'none';
    }
    if (IsItCube === 1) {
        document.getElementById('result_textcube').style.display = 'flex';
        if (!stillWaitingForPlay) {
            document.getElementById('virtual-keyboardcube').style.display = 'block';
        }
    }
    if (IsItPip === 1) {
        document.getElementById('result_text').style.display = 'flex';
    }
    updatePipFillerRows();
}

function getGainBounds(field) {
    if (field === 'win') return [75, 55, 45, 25];
    if (field === 'gammon') return [20, 15, 10, 5];
    return [8, 6, 4, 2];
}

function getGainBucket(value, field) {
    const bounds = getGainBounds(field);
    if (value > bounds[0]) return 0;
    if (value > bounds[1]) return 1;
    if (value > bounds[2]) return 2;
    if (value > bounds[3]) return 3;
    return 4;
}

function getGainBucketRange(bucketIndex, field) {
    const b = getGainBounds(field);
    if (bucketIndex === 0) return [b[0], 100];
    if (bucketIndex === 1) return [b[1], b[0]];
    if (bucketIndex === 2) return [b[2], b[1]];
    if (bucketIndex === 3) return [b[3], b[2]];
    return [0, b[3]];
}

function computeGainGapPct(guessedBucket, realValuePct, field) {
    const [lo, hi] = getGainBucketRange(guessedBucket, field);
    if (realValuePct < lo) return lo - realValuePct;
    if (realValuePct > hi) return realValuePct - hi;
    return 0;
}

function formatGainBoundPct(n) {
    return percentBef + n + percentAft;
}

function getGainBucketLabels(field) {
    const b = getGainBounds(field);
    return [
        '>' + b[0],
        b[1] + '-' + b[0],
        b[2] + '-' + b[1],
        b[3] + '-' + b[2],
        '<' + b[3]
    ];
}

function updateGainButtonLabels() {
    const labels = getGainBucketLabels(gainActiveField);
    for (let i = 0; i < 5; i++) {
        const btn = document.getElementById('gain-btn-' + i);
        if (btn) btn.textContent = labels[i];
    }
}

function recordGainStat(field, correct, bucketDiff, gapPct) {
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    if (!stats.gainTraining) {
        stats.gainTraining = {
            winTotal: 0,
            winCorrect: 0,
            winDiffSum: 0,
            winGapSum: 0,
            gammonTotal: 0,
            gammonCorrect: 0,
            gammonDiffSum: 0,
            gammonGapSum: 0,
            backgammonTotal: 0,
            backgammonCorrect: 0,
            backgammonDiffSum: 0,
            backgammonGapSum: 0
        };
    }
    stats.gainTraining[field + "Total"] = (stats.gainTraining[field + "Total"] || 0) + 1;
    if (correct) stats.gainTraining[field + "Correct"] = (stats.gainTraining[field + "Correct"] || 0) + 1;
    stats.gainTraining[field + "DiffSum"] = (stats.gainTraining[field + "DiffSum"] || 0) + bucketDiff;
    stats.gainTraining[field + "GapSum"] = (stats.gainTraining[field + "GapSum"] || 0) + gapPct;
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
    displayStats();
}

async function submitGainGuess() {
    const order = getGainFieldsOrder();
    for (const field of order) {
        if (gainSelections[field] === null) {
            await mbtAlert(AlertGainMissing, 0);
            return;
        }
    }
    const item = rawHintsForEquity && rawHintsForEquity[0];
    if (!item) return;
    const realValues = {
        win: item.MeWin * 100,
        gammon: item.MeGam * 100,
        backgammon: item.MeBack * 100
    };
    const checkIcon = '<svg width="14" height="14" viewBox="0 0 14 14" style="vertical-align:-2px;"><polyline points="2,7 5.5,10.5 12,3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const crossIcon = '<svg width="14" height="14" viewBox="0 0 14 14" style="vertical-align:-2px;"><line x1="2" y1="2" x2="12" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="2" x2="2" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const resultParts = [];
    order.forEach(field => {
        const realBucket = getGainBucket(realValues[field], field);
        const correct = (gainSelections[field] === realBucket);
        const bucketDiff = realBucket - gainSelections[field];
        const gapPct = computeGainGapPct(gainSelections[field], realValues[field], field);
        recordGainStat(field, correct, bucketDiff, gapPct);
        const label = (field === 'win') ? TextGainAccuracyWin : (field === 'gammon') ? TextGainAccuracyGammon : TextGainAccuracyBackgammon;
        const wrongMark = '<s>' + getGainBucketLabels(field)[gainSelections[field]] + '</s>';
        resultParts.push(label + realValues[field].toFixed(1) + "% (" + (correct ? checkIcon : wrongMark) + ")");
    });
    const gainAnwserSpan = getModeAnswerSpan();
    gainAnwserSpan.innerHTML = resultParts.join(" \u00b7 ");
    const isMixCubeTurnGain = (IsItMix === 1 && IsItCube === 1);
    if (isMixCubeTurnGain) {
        cubeDecisionPending = true;
    }
    hideGainGuessRow(true);
    disableGainKeyboardButtons();
    document.getElementById('command_text').value = '';
    if (!isMixCubeTurnGain) {
        document.getElementById('hintslist').disabled = false;
        document.getElementById('btncube1').disabled = false;
        document.getElementById('btncube2').disabled = false;
    }
}

// ###########
// ### INPUTS ###
// ###########

// **************
// Clavier virtuel
// **************
let keySequenceBuffer = '';
const MAX_BUFFER_LENGTH = 12;

function setupVirtualKeyboard() {
    const keys = document.querySelectorAll('.key-button');
    const commandInput = document.getElementById('command_text');
    if (!commandInput) return;
    keys.forEach(button => {
        const key = button.getAttribute('data-key');
        if (key === null) return;
        if (key === 'clear') {
            let pressTimer;
            let longPressTriggered = false;
            button.addEventListener('mousedown', e => {
                longPressTriggered = false;
                pressTimer = setTimeout(() => {
                    commandInput.value = '';
                    keySequenceBuffer = '';
                    longPressTriggered = true;
                    syncPreviewFromCommandText();
                }, 600);
            });
            button.addEventListener('mouseup', e => {
                if (keytouch === 1) {
                    moveDraft.from = null;
                    moveDraft.moves = [];
                    updateCommandText();
                    resetPreviewBoard();
                } else {
                    clearTimeout(pressTimer);
                    if (longPressTriggered) {
                        commandInput.focus();
                        return;
                    }
                    let currentValue = commandInput.value;
                    if (currentValue.toUpperCase().endsWith('OFF')) {
                        currentValue = currentValue.slice(0, -3);
                        if (keySequenceBuffer.toLowerCase().endsWith('off')) {
                            keySequenceBuffer = keySequenceBuffer.slice(0, -3);
                        }
                    } else if (currentValue.toUpperCase().endsWith('BAR')) {
                        currentValue = currentValue.slice(0, -3);
                        if (keySequenceBuffer.toLowerCase().endsWith('bar')) {
                            keySequenceBuffer = keySequenceBuffer.slice(0, -3);
                        }
                    } else {
                        currentValue = currentValue.slice(0, -1);
                        keySequenceBuffer = keySequenceBuffer.slice(0, -1);
                    }
                    commandInput.value = currentValue;
                    syncPreviewFromCommandText();
                    commandInput.focus();
                }
            });
            button.addEventListener('touchstart', e => {
                e.preventDefault();
                longPressTriggered = false;
                pressTimer = setTimeout(() => {
                    commandInput.value = '';
                    keySequenceBuffer = '';
                    longPressTriggered = true;
                    syncPreviewFromCommandText();
                }, 600);
            });
            button.addEventListener('touchend', e => {
                if (keytouch === 1) {
                    moveDraft.from = null;
                    moveDraft.moves = [];
                    updateCommandText();
                    resetPreviewBoard();
                } else {
                    clearTimeout(pressTimer);
                    if (longPressTriggered) {
                        commandInput.focus();
                        return;
                    }
                    let currentValue = commandInput.value;
                    if (currentValue.toUpperCase().endsWith('OFF')) {
                        currentValue = currentValue.slice(0, -3);
                        if (keySequenceBuffer.toLowerCase().endsWith('off')) {
                            keySequenceBuffer = keySequenceBuffer.slice(0, -3);
                        }
                    } else if (currentValue.toUpperCase().endsWith('BAR')) {
                        currentValue = currentValue.slice(0, -3);
                        if (keySequenceBuffer.toLowerCase().endsWith('bar')) {
                            keySequenceBuffer = keySequenceBuffer.slice(0, -3);
                        }
                    } else {
                        currentValue = currentValue.slice(0, -1);
                        keySequenceBuffer = keySequenceBuffer.slice(0, -1);
                    }
                    commandInput.value = currentValue;
                    syncPreviewFromCommandText();
                    commandInput.focus();
                }
            });
            return;
        }
        button.addEventListener('click', () => {
            keytouch = 0;
            let valueToAppend = key;
            if (key === 'bar') {
                valueToAppend = 'bar';
            }
            commandInput.value += valueToAppend;
            if (key.match(/[0-9\/]/) || key === 'bar') {
                keySequenceBuffer += (key === 'bar' ? 'bar' : key);
            } else {
                keySequenceBuffer = '';
            }
            if (keySequenceBuffer.length > MAX_BUFFER_LENGTH) {
                keySequenceBuffer = keySequenceBuffer.slice(-MAX_BUFFER_LENGTH);
            }
            if (keySequenceBuffer.endsWith('6007/bar')) {
                const logElement = document.getElementById("gnubg_log");
                if (logElement) {
                    logElement.style.display =
                        (logElement.style.display === 'none' || logElement.style.display === '') ?
                        'block' :
                        'none';
                }
                mbtAlert('Show/hide the GNU Backgammon console', 0);
                keySequenceBuffer = '';
            }
            syncPreviewFromCommandText();
            commandInput.focus();
        });
    });
}
document.addEventListener('DOMContentLoaded', setupVirtualKeyboard);

// ******************
// Clavier physique
// ******************
function setupPhysicalKeyboard() {
    const commandInput = document.getElementById('command_text');
    if (!commandInput) return;
    const allowedNumbers = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const keyMap = {
        'b': 'bar',
        'o': 'off',
        '/': '/',
        ' ': ' ',
        'backspace': 'clear',
        'enter': 'enter',
        '0': '0',
        '1': '1',
        '2': '2',
        '3': '3',
        '4': '4',
        '5': '5',
        '6': '6',
        '7': '7',
        '8': '8',
        '9': '9'
    };

    function highlightVirtualKey(key) {
        const mappedKey = keyMap[key.toLowerCase()] || key.toLowerCase();
        const virtualKey = document.querySelector(`.key-button[data-key="${mappedKey}"]`);
        if (virtualKey) {
            virtualKey.classList.add('active');
            setTimeout(() => virtualKey.classList.remove('active'), 150);
        }
    }
    document.addEventListener('keydown', async function(event) {
        if (event.target && event.target.closest && event.target.closest('#mbt-alert-note-box')) {
        return;
        }
        if (document.activeElement !== commandInput) {
            commandInput.focus();
        }
        const key = event.key.toLowerCase();
        if (key === 'enter') {
            const modal = document.getElementById('mbt-modal-alert');
            if (modal && modal.style.display === 'flex') {
                event.preventDefault();
                const buttons = modal.querySelectorAll('button');
                const btnOk = buttons[buttons.length - 1];
                if (btnOk) {
                    btnOk.click();
                    highlightVirtualKey('enter');
                }
                return;
            }
        }
        const pipGuessInlineRow = document.getElementById('pip-guess-inline-row');
        const pipGuessInlineRowRelative = document.getElementById('pip-guess-inline-row-relative');
        const pipRowVisible = (pipGuessInlineRow && pipGuessInlineRow.style.display !== 'none') ||
            (pipGuessInlineRowRelative && pipGuessInlineRowRelative.style.display !== 'none');
        const gainChoiceRow = document.getElementById('gain-choice-row');
        const gainSubmitBtn = document.getElementById('gain-submit');
        const gainRowVisible = gainChoiceRow && gainChoiceRow.style.display !== 'none' &&
            gainSubmitBtn && !gainSubmitBtn.disabled;
        if (pipRowVisible) {
            if (key === 'backspace') {
                event.preventDefault();
                pipKeyPress('clear');
                return;
            }
            if (pipGuessRelative) {
                if (key === '+' || key === '-') {
                    event.preventDefault();
                    setPipRelativeSign(key);
                    return;
                }
                if (key === ' ') {
                    event.preventDefault();
                    const relInput = document.getElementById('pip-input-relative');
                    const currentSign = relInput && relInput.value[0] === '-' ? '-' : '+';
                    setPipRelativeSign(currentSign === '+' ? '-' : '+');
                    return;
                }
            } else if (key === ' ') {
                event.preventDefault();
                switchPipField();
                return;
            }
            if (key === 'enter') {
                event.preventDefault();
                submitPipGuess();
                return;
            }
            if (allowedNumbers.includes(key) || event.code.startsWith('Numpad')) {
                event.preventDefault();
                const number = key.match(/[0-9]/) ? key : event.code.replace('Numpad', '');
                pipKeyPress(number);
                return;
            }
            if (!(key === 'm' || event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                return;
            }
        }
        if (gainRowVisible) {
            if (key === 'enter') {
                event.preventDefault();
                submitGainGuess();
                return;
            }
            if (key === ' ') {
                event.preventDefault();
                switchGainField();
                return;
            }
            if (['1', '2', '3', '4', '5'].includes(key)) {
                event.preventDefault();
                gainKeyPress(parseInt(key, 10) - 1);
                return;
            }
            if (!(key === 'm' || event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                return;
            }
        }
        if (key === 'backspace') {
            event.preventDefault();
            if (keytouch === 1) {
                moveDraft.from = null;
                moveDraft.moves = [];
                updateCommandText();
                resetPreviewBoard();
            } else {
                let currentValue = commandInput.value;
                if (currentValue.endsWith('off')) {
                    currentValue = currentValue.slice(0, -3);
                    if (keySequenceBuffer.toLowerCase().endsWith('off')) {
                        keySequenceBuffer = keySequenceBuffer.slice(0, -3);
                    }
                } else if (currentValue.endsWith('bar')) {
                    currentValue = currentValue.slice(0, -3);
                    if (keySequenceBuffer.toLowerCase().endsWith('bar')) {
                        keySequenceBuffer = keySequenceBuffer.slice(0, -3);
                    }
                } else {
                    currentValue = currentValue.slice(0, -1);
                    keySequenceBuffer = keySequenceBuffer.slice(0, -1);
                }
                commandInput.value = currentValue;
                syncPreviewFromCommandText();
                highlightVirtualKey('backspace');
                return;
            }
        }
        if (key === 'enter') {
            event.preventDefault();
            try {
                const modal = document.getElementById('mbt-modal-alert');
                if (modal && modal.style.display === 'flex') {
                    const buttons = modal.querySelectorAll('button');
                    const btnOk = buttons[buttons.length - 1];
                    if (btnOk) {
                        btnOk.click();
                        highlightVirtualKey('enter');
                        return;
                    }
                }
                if (IsItMix === 0) {
                    if (IsItCube === 0) {
                        const submitButton = document.getElementById("key-button-submit");
                        const isSubmitActive = submitButton && !submitButton.disabled;
                        const form = document.getElementById("command_form");
                        if (isSubmitActive && form && actionButton.value != TextRetry && IsItPip === 0) {
                            form.requestSubmit();
                        } else {
                            const playButton = document.getElementById("run_simulation");
                            if (playButton && !playButton.disabled) {
                                playButton.click();
                            }
                        }
                    } else if (IsItCube === 1) {
                        runSimulationcube();
                    }
                } else {
                    if (IsItCube === 0) {
                        const submitButton = document.getElementById("key-button-submit");
                        const isSubmitActive = submitButton && !submitButton.disabled;
                        const form = document.getElementById("command_form");
                        if (isSubmitActive && form && actionButton.value != TextRetry) {
                            form.requestSubmit();
                        } else if (typeof runSimulation === 'function') {
                            CheckerCubeMix();
                        }
                    } else if (IsItCube === 1) {
                        CheckerCubeMix();;
                    }
                }
            } catch (err) {}
            highlightVirtualKey('enter');
            return;
        }
        if (key === 'a') {
            event.preventDefault();
            (async () => {
                try {
                    if (actionButton.value === TextRetry) {
                        document.querySelector('button[data-key="clear"]').disabled = false;
                        await sequenceCommand(`set board ${window.positionID}`, SequenceTime);
                        await sequenceCommand("set turn somebody", SequenceTime);
                        await sequenceCommand(`set dice ${finalDice1} ${finalDice2}`, SequenceTime);
                        await sequenceCommand("show board", SequenceTime);
                        boardReadyForInput = true;
                        const commandInput = document.getElementById('command_text');
                        if (commandInput) commandInput.value = '';
                        moveDraft.from = null;
                        moveDraft.moves = [];
                        initDice(finalDice1, finalDice2);
                        resetPreviewBoard();
                        updateCommandText();
                        customplay = 1;
                        const hintsList = document.getElementById('hintslist');
                        if (hintsList) hintsList.disabled = true;
                        const run_anwserSpan2 = document.getElementById("run_anwser");
                        if (run_anwserSpan2) run_anwserSpan2.innerHTML = TextTurn;
                        setSubmitMode();
                    }
                } catch (err) {}
                highlightVirtualKey('enter');
            })();
            return;
        }
        if (allowedNumbers.includes(key) || event.code.startsWith('Numpad')) {
            keytouch = 0;
            event.preventDefault();
            const number = key.match(/[0-9]/) ? key : event.code.replace('Numpad', '');
            commandInput.value += number;
            keySequenceBuffer += number;
            syncPreviewFromCommandText();
            highlightVirtualKey(number);
            return;
        }
        if (key === 'b') {
            keytouch = 0;
            event.preventDefault();
            commandInput.value += 'bar';
            keySequenceBuffer += 'bar';
            syncPreviewFromCommandText();
            highlightVirtualKey('b');
            return;
        }
        if (key === 'y') {
            event.preventDefault();
            const btn1 = document.getElementById('btncube1');
            if (btn1 && !btn1.disabled) {
                btn1.click();
            }
            return;
        }
        if (key === 'n') {
            event.preventDefault();
            const btn2 = document.getElementById('btncube2');
            if (btn2 && !btn2.disabled) {
                btn2.click();
            }
            return;
        }
        if (key === 'o') {
            keytouch = 0;
            event.preventDefault();
            commandInput.value += 'off';
            keySequenceBuffer += 'off';
            syncPreviewFromCommandText();
            highlightVirtualKey('o');
            return;
        }
        if (key === 'm') {
            event.preventDefault();
            if (dailyCheckInActive) {
                mbtversion();
                return;
            }
            const btnSubmit = document.getElementById("run_simulation");
            const btnSimuCube = document.getElementById('run_simulationcube');
            const isBusy = (btnSubmit && btnSubmit.disabled) || (btnSimuCube && btnSimuCube.disabled);
            if (isBusy) {
                return;
            }
            mbtversion();
            return;
        }
        const key2 = event.key;
        const code = event.code;
        if (key2 === '/' || code === 'NumpadDivide' || key2 === 'Divide') {
            event.preventDefault();
            event.stopImmediatePropagation();
            keytouch = 0;
            commandInput.value += '/';
            keySequenceBuffer += '/';
            syncPreviewFromCommandText();
            highlightVirtualKey('/');
            return;
        }
        if (key === ' ') {
            keytouch = 0;
            event.preventDefault();
            commandInput.value += ' ';
            keySequenceBuffer = '';
            syncPreviewFromCommandText();
            highlightVirtualKey(' ');
            return;
        }
        if (!event.ctrlKey && !event.metaKey) {
            event.preventDefault();
        }
        if (keySequenceBuffer.length > MAX_BUFFER_LENGTH) {
            keySequenceBuffer = keySequenceBuffer.slice(-MAX_BUFFER_LENGTH);
        }
    });
}
document.addEventListener('DOMContentLoaded', setupPhysicalKeyboard);
document.addEventListener('keydown', async (event) => {
    if (event.target && event.target.closest && event.target.closest('#mbt-alert-note-box')) {
        return;
    }
    const activeElement = document.activeElement;
    if (event.key.toLowerCase() === 'g') {
        event.preventDefault();
        const btnGameChecker = document.getElementById('gamelist');
        const btnGameCube = document.getElementById('gamelistcube');
        const activeBtn = (IsItCube === 1) ? btnGameCube : btnGameChecker;
        if (!activeBtn || activeBtn.disabled) return;
        const modal = document.getElementById('gameListModal');
        if (modal) {
            if (modal.style.display === 'block') {
                modal.style.display = 'none';
            } else {
                const hintsModal = document.getElementById('hintsListModal');
                if (hintsModal && hintsModal.style.display === 'block') {
                    hidehintslist();
                }
                showGameListReport();
            }
        }
        return;
    }
    if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        const btnChecker = document.getElementById('hintslist');
        const btnCube = document.getElementById('hintslistcube');
        const activeBtn = (IsItCube === 1) ? btnCube : btnChecker;
        if (!activeBtn || activeBtn.disabled) return;
        const modal = document.getElementById('hintsListModal');
        if (modal) {
            if (modal.style.display === 'block') {
                hidehintslist();
            } else {
                const gameModal = document.getElementById('gameListModal');
                if (gameModal && gameModal.style.display === 'block') {
                    gameModal.style.display = 'none';
                }
                showhintslist();
            }
        }
        return;
    }
    if (event.key.toLowerCase() === 'c') {
        event.preventDefault();
        if (IsItCube === 1) {
            const buttonM = document.getElementById('single-match-selector');
            if (buttonM && !buttonM.disabled) {
                const nextTypeM = MATCH_LENGTH[activeMatchLength].next;
                activeMatchLength = nextTypeM;
                updateMatchLengthButton(buttonM);
            }
        } else {
            const button = document.getElementById('single-gametype-selector');
            if (button) {
                const nextType = GAME_TYPES[activeGameType].next;
                activeGameType = nextType;
                updateGameTypeButton(button);
            }
        }
        return;
    }
});


// ############
// ### SHARING ###
// ############

// *******************************
// Capture CheckerPlay and Cube
// *******************************
function capture() {
    const sandbox = document.getElementById("capture-sandbox");
    const boardCanvas = document.getElementById("backgammonBoard");
    const btn = document.getElementById("screenshots");
    let CubeOrDice;
    let TitleCapture;
    if (!sandbox || !boardCanvas || !btn) return;
    const originalText = TextScreenshot;
    const hintsHTML = document.getElementById("hintsListContent").innerHTML;
    const buttonIndex = hintsHTML.indexOf("<button");
    const linkMGIndex = hintsHTML.indexOf('<i id="linkMG"');
    let cutIndex = buttonIndex;
    if (linkMGIndex !== -1 && (cutIndex === -1 || linkMGIndex < cutIndex)) {
        cutIndex = linkMGIndex;
    }
    let truncatedHintsHTML = hintsHTML.slice(0, cutIndex === -1 ? hintsHTML.length : cutIndex);
    truncatedHintsHTML = truncatedHintsHTML.replace(/<mark[^>]*>/g, '<mark style="background: transparent !important; text-decoration: underline !important; color: inherit !important;padding: 0 !important; margin: 0 !important;">');
    truncatedHintsHTML = truncatedHintsHTML.replace(/\s*<\/mark>/g, '.</mark>');
    truncatedHintsHTML = truncatedHintsHTML.replace(/<u[^>]*>/g, '<u style="background: transparent !important; text-decoration: none !important; color: inherit !important; opacity:0.5; font-size:18px;">');
    truncatedHintsHTML = truncatedHintsHTML.split(TextMe).join("Me");
    truncatedHintsHTML = truncatedHintsHTML.split(getUnderlinedName(TextGainHintMe, playerColor)).join(getUnderlinedName("Me. ", playerColor));
    if (IsItCube === 0 && (showprobas === 1 || showprobas === 2)) {
        const parts = truncatedHintsHTML.split('<b>6.</b>');
        if (parts.length > 1) {
            truncatedHintsHTML = parts[0];
        }
    }
    btn.disabled = true;
    btn.innerHTML = originalText + '<span class=\"dot\">.</span><span class=\"dot\">.</span><span class=\"dot\">.</span>';
    let boardImgData;
    let colorBg;
    const isDarkCanvas = boardCanvas.classList.contains('dark-mode-canvas');
    const qualityScale = 3;
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = boardCanvas.width * qualityScale;
    tempCanvas.height = boardCanvas.height * qualityScale;
    tempCtx.imageSmoothingEnabled = true;
    tempCtx.imageSmoothingQuality = 'high';
    if (isDarkCanvas) {
        colorBg = '#151515';
        tempCtx.filter = "invert(100%) brightness(1) contrast(0.7) saturate(0)";
    } else {
        colorBg = '#ffffff';
        tempCtx.filter = "none";
    }
    const savedHintArrowMoves = activeHintArrowMoves;
    if (savedHintArrowMoves) {
        activeHintArrowMoves = null;
        drawBoardWithHighlight();
    }
    tempCtx.drawImage(boardCanvas, 0, 0, tempCanvas.width, tempCanvas.height);
    if (savedHintArrowMoves) {
        activeHintArrowMoves = savedHintArrowMoves;
        drawBoardWithHighlight();
    }
    boardImgData = tempCanvas.toDataURL("image/png", 1.0);
    const style = getComputedStyle(document.documentElement);
    const text = style.getPropertyValue('--color-text').trim();
    const accent = style.getPropertyValue('--color-accent').trim();
    const isCounterClockwise = boardCanvas.classList.contains('counter-clockwise');
    const dice1HTML = document.getElementById("dice1top").innerHTML;
    const dice2HTML = document.getElementById("dice2top").innerHTML;
    if (IsItPip === 1) {
        TitleCapture = TextCaptureTitlePosition;
        CubeOrDice = "";
    } else if (IsItCube === 0) {
        TitleCapture = TextCaptureTitleMoves;
        CubeOrDice = `<span class="dice1" style="height:44px;width:44px;">${dice1HTML}</span><span class="dice2" style="height:44px;width:44px;margin-left:0px;">${dice2HTML}</span>`;
    } else {
        TitleCapture = TextCaptureTitleDecision;
        CubeOrDice = document.getElementById('cubeMatch').textContent.replace("[", "<br>[").replace(TextMe, "ME");
        if (playerColor === "#000000") {
            CubeOrDice = CubeOrDice.replace("GNUbg", `<span style="text-decoration:underline;">G</span>NUbg`);
        } else if (opponentColor === "#000000") {
            CubeOrDice = CubeOrDice.replace("ME", `<span style="text-decoration:underline;">M</span>E`);
        }
        CubeOrDice = `<p style="margin:5px 0 8px 0; font-size:14px; line-height:14px;width:120px; color:${colorBg} !important;background:${accent} !important;padding:3px 4px 4px 4px;border-radius:8px;text-align:center;">${CubeOrDice}</p>`;
    }
    sandbox.innerHTML = `
	<div style="width:500px; height:815px; background:${colorBg} !important; color:${text} !important; position:relative; font-family:'Afacad Flux', sans-serif; overflow:hidden; display:flex; flex-direction:column; filter: none !important; opacity: 1 !important;">
	<header style="width:480px;margin-left:10px;padding:10px 20px 14px 20px; display:flex; justify-content:space-between; align-items:center; background: transparent;font-weight:300;border-bottom: 1px solid ${text};">
	<div style="font-size:28px;">M<span style="opacity:0.6">inimalist</span> B<span style="opacity:0.6">ackgammon</span> T<span style="opacity:0.6">rainer</span></div>
	</header>
	<div style="width:100%; text-align:center; padding:10px 0;">
	<img src="${boardImgData}" style="width:480px; height:auto; ${isCounterClockwise ? 'transform: scaleX(-1);' : ''}">
	</div>
	<div style="height:38px; display:flex; justify-content:flex-start; align-items:center; gap:20px; padding-left:10px; filter: none !important;margin-top:10px;">
	${CubeOrDice}
	</div>
	<div style="flex-grow:1; padding:20px; display:flex; flex-direction:column; align-items:center; text-align:center;margin-top:-62px;">
	<h2 style="margin:0 0 0 0; font-size:28px; line-height:26px;width:100%; color:${accent} !important;font-weight:400;">${TitleCapture}</h2>
	<p style="margin:0 0 8px 0; font-size:14px; width:100%; color:${accent} !important;">${TextCaptureBy}</p>
	<pre style="white-space:pre-wrap; font-family:inherit; font-size:19px; line-height:22px; margin:10px; width:90%; border:none; background:transparent !important; color:${text} !important;">${truncatedHintsHTML}</pre>
	</div>
	<div style="position:absolute; bottom:150px; right:5px; width:30px; height:250px; display:flex; align-items:flex-end; justify-content:center;">
	<div style="transform: rotate(-90deg); white-space: nowrap; font-size: 18px; color:${text}; opacity:0.6; font-style: italic; letter-spacing: 1px; transform-origin: center; width: 250px; text-align: right;">https://backgammon-trainer.ovh</div>
	</div>
	</div>`;
    sandbox.style.display = "block";
    setTimeout(() => {
        html2canvas(sandbox, {
            width: 500,
            height: 815,
            scale: 2,
            useCORS: true,
            backgroundColor: colorBg
        }).then(canvas => {
            const link = document.createElement("a");
            link.href = canvas.toDataURL("image/png");
            link.download = `Mbt-${new Date().getTime()}.png`;
            link.click();
            btn.disabled = false;
            btn.innerHTML = originalText;
            sandbox.style.display = "none";
            sandbox.innerHTML = "";
        }).catch(err => {
            btn.disabled = false;
            btn.innerHTML = originalText;
            sandbox.style.display = "none";
        });
    }, 200);
}

// *******************************
// Share Position ID and Match ID
// *******************************
let hints = [];
async function shareid(btn) {
    let shareURL;
    let contentElement;
    if (IsItCube === 0) {
        contentElement = window.positionID;
        const dice1Value = document.getElementById('dice-1-final').textContent;
        const dice2Value = document.getElementById('dice-2-final').textContent;
        shareURL = "https://backgammon-trainer.ovh?" + encodeURIComponent(contentElement) + dice1Value + dice2Value;
    } else {
        contentElement = window.positionID;
        const contentMatch = window.positionMatch;
        let contentWhat = (what === "double/no double") ? "D" : "T";
        shareURL = "https://backgammon-trainer.ovh?" + encodeURIComponent(contentMatch) + "." + encodeURIComponent(contentElement) + "." + window.gnubgScore + "," + window.somebodyScore + "." + limitLength + "." + contentWhat;
    }
    const shareData = {
        title: 'Minimalist Backgammon Trainer',
        text: TextShareID,
        url: shareURL
    };
    const trackShare = (method) => {
        if (window.goatcounter && window.goatcounter.count) {
            window.goatcounter.count({
                path: 'share-' + method,
                title: 'Position Shared via ' + method,
                event: true
            });
        }
    };
    try {
        if (navigator.share) {
            trackShare('native');
            await navigator.share(shareData);
        } else {
            if (shareURL && btn) {
                const originalText = btn.innerText;
                try {
                    await navigator.clipboard.writeText(shareURL);
                    btn.innerText = URLCopy;
                    trackShare('copy');
                    btn.style.pointerEvents = "none";
                    setTimeout(() => {
                        btn.innerText = originalText;
                        btn.style.pointerEvents = "auto";
                    }, 2000);
                } catch (err) {
                    btn.innerText = CopyFail;
                    setTimeout(() => {
                        btn.innerText = originalText;
                    }, 2000);
                }
            }
        }
    } catch (err) {}
}
async function PlayShareCP(d1, d2, positionID, ShareNote) {
    // --- 0. reset touch
    moveDraft.from = null;
    moveDraft.moves = [];
    updateCommandText();
    // --- 1. reset interface
    document.getElementById('run_simulation').disabled = true;
    customplay = 1;
    document.getElementById('gnubg_log').innerHTML = "";
    document.getElementById('hintslist').disabled = true;
    const run_anwserSpan2 = document.getElementById("run_anwser");
    if (run_anwserSpan2) {
        run_anwserSpan2.innerHTML = TextWait;
    }
    // --- 2. const dé
    const cDicePlus = parseInt(d1, 10);
    const cDiceMoins = parseInt(d2, 10);
    d1 = Math.max(cDicePlus, cDiceMoins);
    d2 = Math.min(cDicePlus, cDiceMoins);
    // --- 3. init GNU
    await sequenceCommand("new game", SequenceTime);
    await sequenceCommand("copy", SequenceTime);
    await sequenceCommand("set turn somebody", SequenceTime);
    await sequenceCommand(`set board ${positionID}`, SequenceTime);
    if (lastCommandOutput.toLowerCase().includes("illegal position")) {
        mbtAlert(AlertIDFalse, 0);
        return;
    }
    await sequenceCommand(`set dice ${d1} ${d2}`, SequenceTime);
    // --- 4. affichage des dés
    document.getElementById('dice-1-final').innerHTML = d1;
    document.getElementById('dice-2-final').innerHTML = d2;
    initDice(d1, d2);
    updateDiceDisplay('.dice1', d1);
    updateDiceDisplay('.dice2', d2);
    // --- 5. hints
    runplies = speedMode ? 2 : 3;
    await sequenceCommand("set evaluation chequerplay evaluation plies " + runplies + " ", SequenceTime);
    await sequenceCommand(IsItPip === 1 ? "hint 1" : "hint 10", SequenceTime);
    const finalkoOutput = lastCommandOutput;
    window.lastHintOutput = finalkoOutput;
    const rawAvailableMoves = parseHintMoves(finalkoOutput);
    hints = rawAvailableMoves;
    const hintsSpan = document.getElementById("move_hints");
    displayMoveHints(rawAvailableMoves);
    // --- 6. your turn
    const run_anwserSpan = document.getElementById("run_anwser");
    if (run_anwserSpan) {
        run_anwserSpan.innerHTML = TextTurn;
    }
    // --- 7. PIP
    await sequenceCommand("copy", SequenceTime);
    const finalcopyOutput = lastCommandOutput;
    window.lastCopyOutput = finalcopyOutput;
    const pipCountsRaw = (finalcopyOutput.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
    let pipCountsFormatted = "";
    const match = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
    if (match) {
        const oCount = match[1];
        const xCount = match[2];
        pipCountsFormatted = `PIP. ${getUnderlinedName("GNUbg", opponentColor)} ${oCount} / ${getUnderlinedName(TextMe, playerColor)} ${xCount}`;
    }
    const contentElement2 = document.getElementById('gameListContent');
    contentElement2.style.fontFamily = '\'Afacad Flux\'';
    contentElement2.style.whiteSpace = 'pre';
    const pipLineForDisplayChecker = (IsItPip === 1 && showPipGuess) ? 'PIP. <span class="pip-redacted-block"></span>' : pipCountsFormatted;
    const infoLineChecker = ShareNote ? (TextMyPosNoteLabel + "<span style=\"white-space:pre-wrap;\">" + escapeMyPosNoteHtml(ShareNote) + "</span>") : "...";
    contentElement2.innerHTML = pipLineForDisplayChecker + "<br/>_____________<br/>" + infoLineChecker + "<br/><button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>";
    document.getElementById('gamelist').disabled = false;
    // --- 8. Position Id
    const positionMatch = finalcopyOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
    if (positionMatch) {
        window.positionID = positionMatch[1].trim();
    }
    const matchIdMatchCP = finalcopyOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);
    window.positionMatch = matchIdMatchCP ? matchIdMatchCP[1].trim() : undefined;
    // --- 9. submit actif
    setSubmitButtonState(false);
    boardReadyForInput = (IsItPip === 0);
    if (!dailyCheckInActive) document.getElementById('run_simulation').disabled = false;
    if (IsItPip === 1) {
        if (showPipGuess) {
            showPipGuessRow();
        } else if (gainGuessMode !== 'off') {
            showGainGuessRow();
        }
    }
    // --- 10. vider commande
    const command_textSpan = document.getElementById("command_text");
    if (command_textSpan) {
        command_textSpan.value = "";
    }
}
async function PlayShareCube(ShareMatchId, SharePositionId, ShareScoreOponent, ShareScoreCurrent, ShareMatchLenght, ShareWhat, ShareCubeValue, ShareNote) {
    window.moneyCubeHints = null;
    window.cubeHintShowMoney = false;
    document.getElementById('run_simulationcube').disabled = true;
    window.positionMatch = ShareMatchId;
    window.positionID = SharePositionId;
    window.gnubgScore = ShareScoreOponent;
    window.somebodyScore = ShareScoreCurrent;
    limitLength = ShareMatchLenght;
    what = ShareWhat === "D" ? "double/no double" : "take/pass";
    IsItCube = 1;
    IsItMix = 0;
    IsItPip = 0;
    gainGuessPending = false;
    const bouton = document.getElementById("mbt-button");
    mbtCube();
    moveDraft.from = null;
    moveDraft.moves = [];
    updateCommandText();
    document.getElementById('mbt-button').disabled = true;
    document.getElementById('btncube1').disabled = true;
    document.getElementById('btncube2').disabled = true;
    document.getElementById('btncube1').classList.remove('selected');
    document.getElementById('btncube2').classList.remove('selected');
    document.getElementById('run_simulationcube').disabled = true;
    document.getElementById('single-match-selector').disabled = true;
    document.getElementById('gamelistcube').disabled = true;
    document.getElementById('hintslistcube').disabled = true;
    document.getElementById('gnubg_log').innerHTML = "";
    const cube_anwserSpan = document.getElementById("cube_anwser");
    cube_anwserSpan.innerHTML = TextWait;
    document.querySelector('#dice1cube i').textContent = '64';
    customplay = 1;
    if (ShareMatchLenght === 0 || ShareMatchLenght === "0") {
        await warmUpJacobyIfNeeded();
    }
    await sequenceCommand("set cube use on", SequenceTime);
    await sequenceCommand("set beavers 0", SequenceTime);
    runplies = speedMode ? 2 : 3;
    await sequenceCommand("set evaluation chequerplay evaluation plies " + runplies + " ", SequenceTime);
    if (ShareMatchLenght === 0 || ShareMatchLenght === "0") {
        await sequenceCommand("set jacoby on", SequenceTime);
        await sequenceCommand("new game", SequenceTime);
        await sequenceCommand(`set matchid ${ShareMatchId}`, SequenceTime);
        await sequenceCommand(`set board ${SharePositionId}`, SequenceTime);
    } else {
        await sequenceCommand("set jacoby off", SequenceTime);
        await sequenceCommand(`set matchid ${ShareMatchId}`, SequenceTime);
        await sequenceCommand(`set board ${SharePositionId}`, SequenceTime);
        await sequenceCommand(`set score ${ShareScoreOponent} ${ShareScoreCurrent}`, SequenceTime);
        await sequenceCommand("set crawford off", SequenceTime);
    }
    await sequenceCommand("set player gnubg human", SequenceTimeMove);
    await sequenceCommand("set player somebody human", SequenceTimeMove);
    await sequenceCommand("copy", SequenceTime);
    let actualCubeValue = 1;
    what = (ShareWhat === "D") ? "double/no double" : "take/pass";
    if (ShareWhat === "D") {
        actualCubeValue = (ShareCubeValue && ShareCubeValue > 1) ? ShareCubeValue : 1;
    } else {
        actualCubeValue = (ShareCubeValue && ShareCubeValue > 2) ? ShareCubeValue / 2 : 1;
    }
    if (ShareMatchLenght !== 0 && ShareMatchLenght !== "0") {
        suppressBoardRedraw = true;
        try {
            await warmUpJacobyIfNeeded();
            await setupCubeContext(0, 0, 0, SharePositionId, what, actualCubeValue);
            await sequenceCommand("hint", SequenceTime);
            const moneyCubeDatas = lastCommandOutput;
            const savedShowProbaCube = showprobascube;
            showprobascube = 0;
            const moneyMinimal = formatCubeHint(moneyCubeDatas, what);
            showprobascube = 1;
            const moneyEssential = formatCubeHint(moneyCubeDatas, what);
            showprobascube = 2;
            const moneyRaw = formatCubeHint(moneyCubeDatas, what);
            showprobascube = savedShowProbaCube;
            window.moneyCubeHints = {
                minimal: moneyMinimal,
                essential: moneyEssential,
                raw: moneyRaw
            };
        } finally {
            suppressBoardRedraw = false;
        }
    }
    await setupCubeContext(ShareMatchLenght, ShareScoreOponent, ShareScoreCurrent, SharePositionId, what, actualCubeValue);
    if (what === "double/no double" && actualCubeValue > 1) {
        document.querySelector('#dice1cube i').textContent = String(actualCubeValue);
    }
    await sequenceCommand("hint", SequenceTime);
    const cubeDatas = lastCommandOutput;
    if (cubeDatas.includes("You cannot double")) {
        mbtAlert(AlertDeadCube, 0);
        document.getElementById('btncube1').disabled = true;
        document.getElementById('btncube2').disabled = true;
        document.getElementById('run_simulationcube').disabled = false;
        document.getElementById('single-match-selector').disabled = false;
        document.getElementById('gamelistcube').disabled = false;
        document.getElementById('mbt-button').disabled = false;
        cube_anwserSpan.innerHTML = '';
        return;
    }
    const cubeData = parseCubeHint(cubeDatas);
    cubeDatasHint = formatCubeHint(cubeDatas, what);
    const lines = cubeDatas.trim().split('\n');
    const properActionLine = lines[lines.length - 1].toLowerCase().replace(/redouble/g, "double").replace(/never double/g, "no double");
    const btn1 = document.getElementById('btncube1');
    const btn2 = document.getElementById('btncube2');
    let correctKey = "";
    let isOptional = properActionLine.includes("optional");
    if (what === "double/no double") {
        btn1.textContent = CubeHintDouble;
        btn1.dataset.key = "double";
        btn2.textContent = CubeHintNoDouble;
        btn2.dataset.key = "nodouble";
        if (properActionLine.includes("no double") || properActionLine.includes("too good")) {
            correctKey = "nodouble";
        } else if (properActionLine.includes("double")) {
            correctKey = "double";
        }
    } else {
        btn1.textContent = CubeHintTake;
        btn1.dataset.key = "take";
        btn2.textContent = CubeHintPass;
        btn2.dataset.key = "pass";
        document.querySelector('#dice1cube i').textContent = String(ShareCubeValue || 2);
        if (properActionLine.includes("pass")) {
            correctKey = "pass";
        } else if (properActionLine.includes("take")) {
            correctKey = "take";
        }
    }
    if (isOptional && what === "double/no double") {
        btn1.dataset.cubeEquity = "0";
        btn2.dataset.cubeEquity = "0";
    } else {
        btn1.dataset.cubeEquity = (btn1.dataset.key === correctKey) ? "0" : "1";
        btn2.dataset.cubeEquity = (btn2.dataset.key === correctKey) ? "0" : "1";
    }
    document.getElementById("cubeMatch").innerHTML = getUnderlinedName("GNUbg", opponentColor) + " " + ShareScoreOponent + " - " + ShareScoreCurrent + " " + getUnderlinedName(TextMe, playerColor) + " [" + ShareMatchLenght + "]";
    document.getElementById('btncube1').disabled = false;
    document.getElementById('btncube2').disabled = false;
    document.getElementById('run_simulationcube').disabled = false;
    document.getElementById('single-match-selector').disabled = false;
    document.getElementById('gamelistcube').disabled = false;
    cube_anwserSpan.innerHTML = TextTurnCube;
    document.getElementById('mbt-button').disabled = false;
    await sequenceCommand("copy", SequenceTime);
    const finalcopyOutput = lastCommandOutput;
    const pipCountsRaw = (finalcopyOutput.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
    let pipCountsFormatted = "";
    const match = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
    if (match) {
        const oCount = match[1];
        const xCount = match[2];
        pipCountsFormatted = `PIP. ${getUnderlinedName("GNUbg", opponentColor)} ${oCount} / ${getUnderlinedName(TextMe, playerColor)} ${xCount}`;
    }
    const contentElement2 = document.getElementById('gameListContent');
    contentElement2.style.fontFamily = '\'Afacad Flux\'';
    contentElement2.style.whiteSpace = 'pre';
    const infoLineCube = ShareNote ? (TextMyPosNoteLabel + "<span style=\"white-space:pre-wrap;\">" + escapeMyPosNoteHtml(ShareNote) + "</span>") : "...";
    contentElement2.innerHTML = pipCountsFormatted + "<br/>_____________<br/>" + infoLineCube + "<br/><button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>";
    document.getElementById('gamelist').disabled = false;
    document.getElementById('run_simulationcube').disabled = false;
}
window.shareposition = function(fullID) {
    if (!fullID) return;
    const cleanID = decodeURIComponent(fullID).replace(/^\?/, '').trim();
    const regexChecker = /^[A-Za-z0-9+/]{8,14}\d{2}$/;
    const regexCube = /^[A-Za-z0-9+/]{8,14}\.[A-Za-z0-9+/]{8,14}\.\d+,\d+\.\d+\.[DT]$/;
    let formatValide = false;
    if (regexChecker.test(cleanID)) {
        formatValide = true;
    } else if (regexCube.test(cleanID)) {
        formatValide = true;
    }
    if (!formatValide) {
        mbtAlert(AlertIDFalse, 0);
        return;
    }
    const lastChar = cleanID.slice(-1);
    const secondLastChar = cleanID.slice(-2, -1);
    const isDiceFormat = /^[1-6]$/.test(lastChar) && /^[1-6]$/.test(secondLastChar);
    if (!isDiceFormat) {
        try {
            const segments = cleanID.split('.');
            if (segments.length >= 4) {
                const ShareMatchId = segments[0];
                const SharePositionId = segments[1];
                const ShareScoreOponent = parseInt(segments[2].split(',')[0]);
                const ShareScoreCurrent = parseInt(segments[2].split(',')[1]);
                const ShareMatchLenght = parseInt(segments[3]);
                const ShareWhat = segments[4];
                let bouton = document.getElementById("mbt-button");
                bouton.innerHTML = "64";
                bouton.dataset.state = "64";
                PlayShareCube(ShareMatchId, SharePositionId, ShareScoreOponent, ShareScoreCurrent, ShareMatchLenght, ShareWhat);
            } else {
                mbtAlert(AlertIDFalse, 0);
            }
        } catch (e) {
            mbtAlert(AlertIDFalse, 0);
        }
    } else {
        try {
            const d2 = lastChar;
            const d1 = secondLastChar;
            finalDice1 = parseInt(d1);
            finalDice2 = parseInt(d2);
            const positionID = cleanID.slice(0, -2);
            if (positionID.length > 5) {
                PlayShareCP(d1, d2, positionID);
            } else {
                mbtAlert(AlertIDFalse, 0);
            }
        } catch (e) {
            mbtAlert(AlertIDFalse, 0);
        }
    }
};


// ##############
// ### STATISTICS ###
// ##############

// *************
// Statistiques
// ************
const STATS_KEY = 'backgammonRankStats';
const MAX_RATING_SLOT = 80;

function getInitialStats() {
    const createNewStatsObject = () => ({
        totalRunsPlayed: 0,
        rankCounts: new Array(11).fill(0),
        equityLossAvg: 0,
        equityLossCount: 0,
        totalrunplayedblunder: 0,
        amountblunder: 0,
        errorCategories: {
            "Best move": {
                count: 0,
                subs: {}
            },
            "Minor optimization": {
                count: 0,
                subs: {}
            },
            "Safety error": {
                count: 0,
                subs: {}
            },
            "Missed attacking opportunity": {
                count: 0,
                subs: {}
            },
            "Structural miss": {
                count: 0,
                subs: {}
            },
            "Racing inefficiency": {
                count: 0,
                subs: {}
            },
            "Passive error": {
                count: 0,
                subs: {}
            },
            "Positional mis-evaluation": {
                count: 0,
                subs: {}
            },
        }
    });
    const createNewCubeStatsObject = () => ({
        doubleTotal: 0,
        doubleCorrect: 0,
        noDoubleTotal: 0,
        noDoubleCorrect: 0,
        takeTotal: 0,
        takeCorrect: 0,
        passTotal: 0,
        passCorrect: 0,
        equityLossDoubleAvg: 0,
        equityLossDoubleCount: 0,
        equityLossTakeAvg: 0,
        equityLossTakeCount: 0,
        cubeBlunderCount: 0,
        cubeBlunderTotal: 0,
        cubeErrorCategories: {
            "Minor cube optimization": {
                count: 0,
                subs: {}
            },
            "Double window error": {
                count: 0,
                subs: {}
            },
            "Take/Pass error": {
                count: 0,
                subs: {}
            },
            "Evaluation error": {
                count: 0,
                subs: {}
            },
            "Match score error": {
                count: 0,
                subs: {}
            }
        }
    });
    return {
        opening: createNewStatsObject(),
        middle: createNewStatsObject(),
        bearoff: createNewStatsObject(),
        money: createNewCubeStatsObject(),
        match5: createNewCubeStatsObject(),
        match11: createNewCubeStatsObject(),
        checkerBlunderLogs: [],
        cubeBlunderLogs: [],
        checkerStreakCurrent: 0,
        checkerStreakHigh: 0,
        cubeStreakCurrent: 0,
        cubeStreakHigh: 0,
        dailyCheckInLogs: [],
        dailyCheckInLastAttempt: '',
        pipTraining: {
            gnubgTotal: 0,
            gnubgCorrect: 0,
            gnubgGapSum: 0,
            gnubgAccuracySum: 0,
            gnubgDiffSum: 0,
            meTotal: 0,
            meCorrect: 0,
            meGapSum: 0,
            meAccuracySum: 0,
            meDiffSum: 0
        },
        relativePipTraining: {
            total: 0,
            correct: 0,
            gapSum: 0,
            accuracySum: 0,
            diffSum: 0
        },
        gainTraining: {
            winTotal: 0,
            winCorrect: 0,
            winDiffSum: 0,
            winGapSum: 0,
            gammonTotal: 0,
            gammonCorrect: 0,
            gammonDiffSum: 0,
            gammonGapSum: 0,
            backgammonTotal: 0,
            backgammonCorrect: 0,
            backgammonDiffSum: 0,
            backgammonGapSum: 0
        }
    };
}

const TENDENCY_THRESHOLD = 0.3;

function getTendencyText(avgDiff) {
    if (avgDiff > TENDENCY_THRESHOLD) return TextTendencyHigh;
    if (avgDiff < -TENDENCY_THRESHOLD) return TextTendencyLow;
    return TextTendencyBalanced;
}
let percentBef = "";
let percentAft = "%";

function computePipAccuracy(gap, real, k) {
    if (real <= 0) return gap === 0 ? 100 : 0;
    const kFactor = (typeof k === 'number') ? k : 2.5;
    return Math.max(0, 1 - (kFactor * gap / real)) * 100;
}

function recordPipStat(gnubgCorrect, meCorrect, gnubgGap, meGap, gnubgAccuracy, meAccuracy, gnubgDiff, meDiff) {
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    if (!stats.pipTraining) {
        stats.pipTraining = {
            gnubgTotal: 0,
            gnubgCorrect: 0,
            gnubgGapSum: 0,
            gnubgAccuracySum: 0,
            gnubgDiffSum: 0,
            meTotal: 0,
            meCorrect: 0,
            meGapSum: 0,
            meAccuracySum: 0,
            meDiffSum: 0
        };
    }
    stats.pipTraining.gnubgTotal++;
    if (gnubgCorrect) stats.pipTraining.gnubgCorrect++;
    stats.pipTraining.gnubgGapSum = (stats.pipTraining.gnubgGapSum || 0) + gnubgGap;
    stats.pipTraining.gnubgAccuracySum = (stats.pipTraining.gnubgAccuracySum || 0) + gnubgAccuracy;
    stats.pipTraining.gnubgDiffSum = (stats.pipTraining.gnubgDiffSum || 0) + gnubgDiff;
    stats.pipTraining.meTotal++;
    if (meCorrect) stats.pipTraining.meCorrect++;
    stats.pipTraining.meGapSum = (stats.pipTraining.meGapSum || 0) + meGap;
    stats.pipTraining.meAccuracySum = (stats.pipTraining.meAccuracySum || 0) + meAccuracy;
    stats.pipTraining.meDiffSum = (stats.pipTraining.meDiffSum || 0) + meDiff;
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
    displayStats();
}

function recordRelativePipStat(relativeCorrect, relativeGap, relativeAccuracy, relativeDiff) {
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    if (!stats.relativePipTraining) {
        stats.relativePipTraining = {
            total: 0,
            correct: 0,
            gapSum: 0,
            accuracySum: 0,
            diffSum: 0
        };
    }
    stats.relativePipTraining.total++;
    if (relativeCorrect) stats.relativePipTraining.correct++;
    stats.relativePipTraining.gapSum = (stats.relativePipTraining.gapSum || 0) + relativeGap;
    stats.relativePipTraining.accuracySum = (stats.relativePipTraining.accuracySum || 0) + relativeAccuracy;
    stats.relativePipTraining.diffSum = (stats.relativePipTraining.diffSum || 0) + relativeDiff;
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
    displayStats();
}


function displayStats() {
    const statsid = document.getElementById("stats");
    const statscubeid = document.getElementById("statscube");
    const statspipid = document.getElementById("statspip");
    if (!statsid && !statscubeid) return;
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    const storedLang = localStorage.getItem('langPref');
    if (storedLang && ['tr'].includes(storedLang.toLowerCase())) {
        percentBef = "%";
        percentAft = "";
    }
    // --- CHECKERPLAY ---
    if (statsid) {
        let html = "<br/>";
        const CAT_KEYS = [
            "Best move", "Minor optimization", "Safety error",
            "Missed attacking opportunity", "Structural miss",
            "Racing inefficiency", "Passive error", "Positional mis-evaluation"
        ];
        const globalCats = {};
        CAT_KEYS.forEach(k => globalCats[k] = {
            count: 0,
            subs: {}
        });
        ["opening", "middle", "bearoff"].forEach(phase => {
            const ec = (stats[phase] && stats[phase].errorCategories) || {};
            CAT_KEYS.forEach(k => {
                if (ec[k]) {
                    globalCats[k].count += ec[k].count || 0;
                    Object.entries(ec[k].subs || {}).forEach(([sub, cnt]) => {
                        globalCats[k].subs[sub] = (globalCats[k].subs[sub] || 0) + cnt;
                    });
                }
            });
        });
        const totalCatMoves = CAT_KEYS.reduce((s, k) => s + globalCats[k].count, 0);
        if (totalCatMoves > 0) {
            html += "<h4>" + AnalTitle + "</h4>";
            CAT_KEYS.filter(k => k !== "Best move" && k !== "Positional mis-evaluation").forEach(k => {
                const cnt = globalCats[k].count;
                const pct = ((cnt / totalCatMoves) * 100).toFixed(1);
                const subs = globalCats[k].subs;
                const subEntries = Object.entries(subs).sort((a, b) => b[1] - a[1]);
                const wordingMap2 = {
                    "Slight positional adjustment": AnalSub1,
                    "Major strategic error": AnalSub2,
                    "Gives up initiative / Overly cautious": AnalSub3,
                    "Unnecessary blot": AnalSub4,
                    "Vulnerable to hit": AnalSub5,
                    "Missed obvious hit": AnalSub6,
                    "Passive in dynamic position": AnalSub7,
                    "Breaks prime": AnalSub8,
                    "Missed point consolidation": AnalSub9,
                    "Loss of defensive point": AnalSub10,
                    "Non-optimal pip gain": AnalSub11,
                    "Slight pip adjustment": AnalSub12,
                    "Equivalent move": AnalSub13,
                    "Significant pip loss": AnalSub14,
                    "Inefficient bearing off": AnalSub15,
                    "Missed tactical hit": AnalSub16,
                    "Loss of timing": AnalSub17,
                    "Loss of containment": AnalSub18,
                    "Suboptimal hit / Wrong target": AnalSub19,
                    "Failed escape / Loss of anchor": AnalSub20,
                    "Missed prime consolidation": AnalSub21,
                    "Loss of structural point": AnalSub22,
                    "Missed attacking opportunity": AnalSub23,
                    "Suboptimal hit / Incomplete attack": AnalSub24,
                    "Preserves prime structure": AnalSub25,
                    "Preserves key structure": AnalSub26,
                    "Builds the prime": AnalSub27,
                    "Builds the key point": AnalSub28,
                    "Secures the anchor": AnalSub29,
                    "Escapes safely": AnalSub30,
                    "Plays it safe": AnalSub31,
                    "Avoids unnecessary risk": AnalSub32,
                    "Seizes the attack": AnalSub33,
                    "Finds the right target": AnalSub34,
                    "Completes the attack": AnalSub35,
                    "Maximizes racing efficiency": AnalSub36,
                    "Optimal bear-off": AnalSub37,
                    "Maintains containment": AnalSub38,
                    "Preserves timing": AnalSub39,
                    "Seizes the initiative": AnalSub40,
                    "Reads the position correctly": AnalSub41,
                    "No single dominant reason — just the best overall balance": AnalSub42,
                    "Solid all-round choice": AnalSub43,
                    "Too few alternatives to draw a clear lesson from": AnalSub44
                };
                const subDetail = subEntries.length > 0 ?
                    subEntries.map(([s, c]) => {
                        const sp = ((c / cnt) * 100).toFixed(1);
                        const translatedSub = wordingMap2[s] || s;
                        return `• ${translatedSub}: ${c} (${percentBef}${sp}${percentAft})`;
                    }).join('\n') :
                    "";
                if (k === "Minor optimization") {
                    k = AnalCat1;
                } else if (k === "Safety error") {
                    k = AnalCat2;
                } else if (k === "Missed attacking opportunity") {
                    k = AnalCat3;
                } else if (k === "Structural miss") {
                    k = AnalCat4;
                } else if (k === "Racing inefficiency") {
                    k = AnalCat5;
                } else if (k === "Passive error") {
                    k = AnalCat6;
                } else if (k === "Positional mis-evaluation") {
                    k = AnalCat7;
                }
                const alertMsg = `${k}: ${cnt} (${percentBef}${pct}${percentAft})\n\n${subDetail}`;
                html += `<div style="display:flex;align-items:center;gap:6px;margin:4px 0;">
				  <span style="min-width:250px;">${k}</span>
				  <div style="flex:1;background:#eee;border-radius:4px;height:12px;">
					  <div style="width:${pct}%;background:var(--color-medium);height:12px;border-radius:4px;
						  min-width:${cnt>0?'4px':'0'}"></div>
				  </div>
				  <span style="min-width:60px;text-align:right;font-size:0.9em;">${percentBef}${pct}${percentAft}</span>
				  <span style="cursor:pointer;font-size:1em;"
					  onclick="mbtAlert('${alertMsg
						  .replace(/'/g, "\\'")
						  .replace(/\s*\n\s*/, "\\n")
						  .replace(/\s*\n\s*/g, "\\n")
						}', 0)">+</span>
			  </div>`;
            });
            html += "<br/>";
        }
        const categories = [{
            key: "opening",
            title: "1. " + TypeOpen
        }, {
            key: "middle",
            title: "2. " + TypeMid
        }, {
            key: "bearoff",
            title: "3. " + TypeEnd
        }];
        categories.forEach(cat => {
            if (!stats[cat.key]) stats[cat.key] = getInitialStats()[cat.key];
            const cs = stats[cat.key];
            const total = cs.totalRunsPlayed || 0;
            const bPct = cs.totalrunplayedblunder > 0 ? ((cs.amountblunder / cs.totalrunplayedblunder) * 100).toFixed(1) : "0.0";
            html += "<h4>" + cat.title + "</h4>";
            html += "<p>" + TextSTotal + "<strong>" + total + "</strong><br/>" + TextSAverage + "<strong>" + (cs.equityLossAvg || 0).toFixed(3) + "</strong><br/>Blunders: <strong>" + percentBef + bPct + percentAft + "</strong></p>";
            html += "<table><thead><tr><th>" + TextSRanking + "</th><th>" + TextSRankingMove + "</th></tr></thead><tbody>";
            for (let i = 0; i < 10; i++) {
                const pct = total > 0 ? ((cs.rankCounts[i] / total) * 100).toFixed(1) : "0.0";
                html += "<tr style=\"" + (i === 0 ? "font-weight: bold; " : "") + "\"><td>" + TextSMove + " " + (i + 1) + "</td><td>" + cs.rankCounts[i] + " (" + percentBef + pct + percentAft + ")</td></tr>";
            }
            html += "<tr><td>" + TextSRanked + "</td><td>" + (cs.rankCounts[10] || 0) + " (" + percentBef + (total > 0 ? ((cs.rankCounts[10] / total) * 100).toFixed(1) : "0.0") + percentAft + ")</td></tr></tbody></table>";
        });
        statsid.innerHTML = html;
    }
    // --- CUBE ---
    if (statscubeid) {
        let htmlCube = "<br/>";
        const CUBE_CAT_KEYS = [
            "Minor cube optimization", "Double window error",
            "Take/Pass error", "Evaluation error", "Match score error"
        ];
        const globalCubeCats = {};
        CUBE_CAT_KEYS.forEach(k => globalCubeCats[k] = {
            count: 0,
            subs: {}
        });
        ["money", "match5", "match11"].forEach(phase => {
            const ec = (stats[phase] && stats[phase].cubeErrorCategories) || {};
            CUBE_CAT_KEYS.forEach(k => {
                if (ec[k]) {
                    globalCubeCats[k].count += ec[k].count || 0;
                    Object.entries(ec[k].subs || {}).forEach(([sub, cnt]) => {
                        globalCubeCats[k].subs[sub] = (globalCubeCats[k].subs[sub] || 0) + cnt;
                    });
                }
            });
        });
        const totalCubeCatMoves = CUBE_CAT_KEYS.reduce((s, k) => s + globalCubeCats[k].count, 0);
        if (totalCubeCatMoves > 0) {
            htmlCube += "<h4>" + AnalCubeTitleGlobal + "</h4>";
            CUBE_CAT_KEYS.filter(k => k !== "Evaluation error").forEach(k => {
                const cnt = globalCubeCats[k].count;
                const pct = ((cnt / totalCubeCatMoves) * 100).toFixed(1);
                const subs = globalCubeCats[k].subs;
                const subEntries = Object.entries(subs).sort((a, b) => b[1] - a[1]);
                const wordingMapCube = {
                    "Borderline decision": AnalCubeSub1,
                    "Slight timing issue": AnalCubeSub2,
                    "Dead Cube misread": AnalCubeSub3,
                    "Post-Crawford missed mandatory double": AnalCubeSub4,
                    "Gammon-Go tactical misread": AnalCubeSub5,
                    "Gammon-Save defensive misread": AnalCubeSub6,
                    "Wrong match point take/pass adjustment": AnalCubeSub7,
                    "Missed too good": AnalCubeSub8,
                    "Premature double": AnalCubeSub9,
                    "Late double": AnalCubeSub10,
                    "Missed double / Loss of market": AnalCubeSub11,
                    "Wrong gammon evaluation": AnalCubeSub12,
                    "Too bold take": AnalCubeSub13,
                    "Gammon fear": AnalCubeSub14,
                    "Too cautious pass": AnalCubeSub15,
                    "Doubled into too good position": AnalCubeSub16,
                    "Crawford rule misapplication": AnalCubeSub17,
                    "Waits for the right moment": AnalCubeSub18,
                    "Seizes the market window": AnalCubeSub19,
                    "Doubles at the right time": AnalCubeSub20,
                    "Doubles before it's too good": AnalCubeSub21,
                    "Holds the cube to play for more": AnalCubeSub22,
                    "Reads the match score correctly": AnalCubeSub23,
                    "Applies the post-Crawford rule correctly": AnalCubeSub24,
                    "Respects the Crawford rule": AnalCubeSub25,
                    "Reads the gammon-go situation correctly": AnalCubeSub26,
                    "Plays the gammon-save correctly": AnalCubeSub27,
                    "Adjusts correctly for the match score": AnalCubeSub28,
                    "Takes only when justified": AnalCubeSub29,
                    "Takes the calculated risk": AnalCubeSub30,
                    "Doesn't overweight gammon risk": AnalCubeSub31,
                    "Evaluates gammon chances correctly": AnalCubeSub32,
                    "No clear-cut reason — just the soundest decision": AnalCubeSub33
                };
                const subDetail = subEntries.length > 0 ?
                    subEntries.map(([s, c]) => {
                        const sp = ((c / cnt) * 100).toFixed(1);
                        const translatedSub = wordingMapCube[s] || s;
                        return `• ${translatedSub}: ${c} (${percentBef}${sp}${percentAft})`;
                    }).join('\n') :
                    "";
                let kDisplay = k;
                if (k === "Minor cube optimization") kDisplay = AnalCubeCat1;
                else if (k === "Double window error") kDisplay = AnalCubeCat2;
                else if (k === "Take/Pass error") kDisplay = AnalCubeCat3;
                else if (k === "Evaluation error") kDisplay = AnalCubeCat4;
                else if (k === "Match score error") kDisplay = AnalCubeCat5;
                const alertMsg = `${kDisplay}: ${cnt} (${percentBef}${pct}${percentAft})\n\n${subDetail}`;
                htmlCube += `<div style="display:flex;align-items:center;gap:6px;margin:4px 0;">
                    <span style="min-width:250px;">${kDisplay}</span>
                    <div style="flex:1;background:#eee;border-radius:4px;height:12px;">
                        <div style="width:${pct}%;background:var(--color-medium);height:12px;border-radius:4px;
                            min-width:${cnt>0?'4px':'0'}"></div>
                    </div>
                    <span style="min-width:60px;text-align:right;font-size:0.9em;">${percentBef}${pct}${percentAft}</span>
                    <span style="cursor:pointer;font-size:1em;"
                        onclick="mbtAlert('${alertMsg
                            .replace(/'/g, "\\'")
                            .replace(/\s*\n\s*/, "\\n")
                            .replace(/\s*\n\s*/g, "\\n")
                        }', 0)">+</span>
                </div>`;
            });
            htmlCube += "<br/>";
        }
        const cubeCategories = [{
            key: "money",
            title: "1. " + TextMatchMG
        }, {
            key: "match5",
            title: "2. " + TextMatch5P
        }, {
            key: "match11",
            title: "3. " + TextMatch11P
        }];
        cubeCategories.forEach(cat => {
            if (!stats[cat.key]) stats[cat.key] = getInitialStats()[cat.key];
            const cs = stats[cat.key];
            const getPct = (val, total) => total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
            const bPct = (cs.cubeBlunderTotal || 0) > 0 ? ((cs.cubeBlunderCount / cs.cubeBlunderTotal) * 100).toFixed(1) : "0.0";
            const totalDND = (cs.doubleTotal || 0) + (cs.noDoubleTotal || 0);
            const totalTP = (cs.takeTotal || 0) + (cs.passTotal || 0);
            const totalDNDTP = totalDND + totalTP
            htmlCube += "<h4>" + cat.title + "</h4>";
            htmlCube += "<p>" + TextSTotal + " <strong>" + totalDNDTP + "</strong><br/>";
            htmlCube += TextStatsDoubleNoDouble + "<strong>" + (cs.equityLossDoubleAvg || 0).toFixed(3) + "</strong><br/>";
            htmlCube += TextStatsTakePass + "<strong>" + (cs.equityLossTakeAvg || 0).toFixed(3) + "</strong><br/>";
            htmlCube += TextStatsBlunders + "<strong>" + percentBef + bPct + percentAft + "</strong></p>";
            htmlCube += "<table><thead><tr><th style=\"border:none\"></th><th>" + TextCorrect + "</th><th>" + TextFalse + "</th></tr></thead><tbody>";
            [{
                    label: CubeHintDouble,
                    tot: cs.doubleTotal || 0,
                    corr: cs.doubleCorrect || 0
                },
                {
                    label: CubeHintNoDouble,
                    tot: cs.noDoubleTotal || 0,
                    corr: cs.noDoubleCorrect || 0
                },
                {
                    label: CubeHintTake,
                    tot: cs.takeTotal || 0,
                    corr: cs.takeCorrect || 0
                },
                {
                    label: CubeHintPass,
                    tot: cs.passTotal || 0,
                    corr: cs.passCorrect || 0
                }
            ].forEach(row => {
                let falesCount = row.tot - row.corr;
                htmlCube += "<tr><td>" + row.label + "</td><td>" + row.corr + " (" + percentBef + getPct(row.corr, row.tot) + percentAft + ")</td><td>" + falesCount + " (" + percentBef + getPct(falesCount, row.tot) + percentAft + ")</td></tr>";
            });
            htmlCube += "</tbody></table>";
        });
        statscubeid.innerHTML = htmlCube;
    }
    // --- PIP ---
    if (statspipid) {
        let htmlPip = "";
        const colHeaderRowLabeled = "<tr><th style=\"border:none\"></th><th>" + TextColPercent + "</th><th>" + TextColAvgGap + "</th><th>" + TextColTendency + "</th></tr>";
        const colHeaderRow = "<tr><th>" + TextColPercent + "</th><th>" + TextColAvgGap + "</th><th>" + TextColTendency + "</th></tr>";
        if (stats.pipTraining && stats.pipTraining.gnubgTotal > 0) {
            const gnubgAvgAccuracy = ((stats.pipTraining.gnubgAccuracySum || 0) / stats.pipTraining.gnubgTotal).toFixed(1);
            const meAvgAccuracy = ((stats.pipTraining.meAccuracySum || 0) / stats.pipTraining.meTotal).toFixed(1);
            const gnubgAvgGap = ((stats.pipTraining.gnubgGapSum || 0) / stats.pipTraining.gnubgTotal).toFixed(1);
            const meAvgGap = ((stats.pipTraining.meGapSum || 0) / stats.pipTraining.meTotal).toFixed(1);
            const gnubgAvgDiff = (stats.pipTraining.gnubgDiffSum || 0) / stats.pipTraining.gnubgTotal;
            const meAvgDiff = (stats.pipTraining.meDiffSum || 0) / stats.pipTraining.meTotal;
            htmlPip += "<h4>" + TextPipAccuracyTitle + "</h4>";
            htmlPip += "<p>" + TextSTotal + " <strong>" + stats.pipTraining.gnubgTotal + "</strong></p>";
            htmlPip += "<table><thead>" + colHeaderRowLabeled + "</thead><tbody>";
            htmlPip += "<tr><td><b>" + TextPipGnubg + "</b></td><td>" + gnubgAvgAccuracy + percentAft + "</td><td>" + gnubgAvgGap + "</td><td>" + getTendencyText(gnubgAvgDiff) + "</td></tr>";
            htmlPip += "<tr><td><b>" + TextPipMe + "</b></td><td>" + meAvgAccuracy + percentAft + "</td><td>" + meAvgGap + "</td><td>" + getTendencyText(meAvgDiff) + "</td></tr>";
            htmlPip += "</tbody></table>";
        }
        if (stats.relativePipTraining && stats.relativePipTraining.total > 0) {
            const relativeAvgAccuracy = ((stats.relativePipTraining.accuracySum || 0) / stats.relativePipTraining.total).toFixed(1);
            const relativeAvgGap = ((stats.relativePipTraining.gapSum || 0) / stats.relativePipTraining.total).toFixed(1);
            const relativeAvgDiff = (stats.relativePipTraining.diffSum || 0) / stats.relativePipTraining.total;
            htmlPip += "<h4>" + TextRPipAccuracyTitle + "</h4>";
            htmlPip += "<p>" + TextSTotal + " <strong>" + stats.relativePipTraining.total + "</strong></p>";
            htmlPip += "<table><thead>" + colHeaderRow + "</thead><tbody>";
            htmlPip += "<tr><td>" + relativeAvgAccuracy + percentAft + "</td><td>" + relativeAvgGap + "</td><td>" + getTendencyText(relativeAvgDiff) + "</td></tr>";
            htmlPip += "</tbody></table>";
        }
        if (stats.gainTraining && (stats.gainTraining.winTotal > 0 || stats.gainTraining.gammonTotal > 0 || stats.gainTraining.backgammonTotal > 0)) {
            if (stats.gainTraining.winTotal > 0) {
                htmlPip += "<h4>" + TextGainAccuracyTitle + "</h4>";
                const winPct = ((stats.gainTraining.winCorrect / stats.gainTraining.winTotal) * 100).toFixed(1);
                const winAvgDiff = (stats.gainTraining.winDiffSum || 0) / stats.gainTraining.winTotal;
                const winAvgGap = ((stats.gainTraining.winGapSum || 0) / stats.gainTraining.winTotal).toFixed(1);
                htmlPip += "<p>" + TextSTotal + " <strong>" + stats.gainTraining.winTotal + "</strong></p>";
                htmlPip += "<table><thead>" + colHeaderRow + "</thead><tbody>";
                htmlPip += "<tr><td>" + winPct + percentAft + "</td><td>" + winAvgGap + percentAft + "</td><td>" + getTendencyText(winAvgDiff) + "</td></tr>";
                htmlPip += "</tbody></table>";
            }
            if (stats.gainTraining.gammonTotal > 0) {
                htmlPip += "<h4>" + TextGainAccuracyTitle2 + "</h4>";
                const gammonPct = ((stats.gainTraining.gammonCorrect / stats.gainTraining.gammonTotal) * 100).toFixed(1);
                const gammonAvgDiff = (stats.gainTraining.gammonDiffSum || 0) / stats.gainTraining.gammonTotal;
                const gammonAvgGap = ((stats.gainTraining.gammonGapSum || 0) / stats.gainTraining.gammonTotal).toFixed(1);
                htmlPip += "<p>" + TextSTotal + " <strong>" + stats.gainTraining.gammonTotal + "</strong></p>";
                htmlPip += "<table><thead>" + colHeaderRow + "</thead><tbody>";
                htmlPip += "<tr><td>" + gammonPct + percentAft + "</td><td>" + gammonAvgGap + percentAft + "</td><td>" + getTendencyText(gammonAvgDiff) + "</td></tr>";
                htmlPip += "</tbody></table>";
            }
            if (stats.gainTraining.backgammonTotal > 0) {
                htmlPip += "<h4>" + TextGainAccuracyTitle3 + "</h4>";
                const backgammonPct = ((stats.gainTraining.backgammonCorrect / stats.gainTraining.backgammonTotal) * 100).toFixed(1);
                const backgammonAvgDiff = (stats.gainTraining.backgammonDiffSum || 0) / stats.gainTraining.backgammonTotal;
                const backgammonAvgGap = ((stats.gainTraining.backgammonGapSum || 0) / stats.gainTraining.backgammonTotal).toFixed(1);
                htmlPip += "<p>" + TextSTotal + " <strong>" + stats.gainTraining.backgammonTotal + "</strong></p>";
                htmlPip += "<table><thead>" + colHeaderRow + "</thead><tbody>";
                htmlPip += "<tr><td>" + backgammonPct + percentAft + "</td><td>" + backgammonAvgGap + percentAft + "</td><td>" + getTendencyText(backgammonAvgDiff) + "</td></tr>";
                htmlPip += "</tbody></table><br/>";
            }
        }
        statspipid.innerHTML = htmlPip || ("<p>" + TextPipNoStatsYet + "</p>");
    }
    updateOverallRating();
    displayBlunders();
    updateBlunderBadge();
}

function updateStats(userRank, gameTypeKey, equityLossValue, isCube = false) {
    let finalKey = gameTypeKey;
    if (isCube) {
        if (window.currentMatchLength === 0) finalKey = 'money';
        else if (window.currentMatchLength === 5) finalKey = 'match5';
        else if (window.currentMatchLength === 11) finalKey = 'match11';
    }
    if (finalKey === 'classic' || !finalKey) return;
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    if (!stats[finalKey]) {
        const initial = getInitialStats();
        stats[finalKey] = initial[finalKey];
    }
    if (stats.checkerStreakCurrent === undefined) {
        stats.checkerStreakCurrent = 0;
        stats.checkerStreakHigh = 0;
        stats.cubeStreakCurrent = 0;
        stats.cubeStreakHigh = 0;
    }
    const cs = stats[finalKey];
    const val = Number(equityLossValue) || 0;
    const isBlunder = val <= blunderThreshold;
    if (!isCube) {
        if (isBlunder) {
            stats.checkerStreakCurrent = 0;
        } else {
            stats.checkerStreakCurrent++;
            if (stats.checkerStreakCurrent > stats.checkerStreakHigh) {
                stats.checkerStreakHigh = stats.checkerStreakCurrent;
            }
        }
        cs.totalRunsPlayed = (cs.totalRunsPlayed || 0) + 1;
        cs.totalrunplayedblunder = (cs.totalrunplayedblunder || 0) + 1;
        if (isBlunder) cs.amountblunder++;
        let index = (userRank >= 1 && userRank <= 10) ? userRank - 1 : 10;
        cs.rankCounts[index]++;
        if (!isCube && window.lastErrorClassification) {
            const {
                main,
                sub
            } = window.lastErrorClassification;
            if (!cs.errorCategories) cs.errorCategories = {};
            if (!cs.errorCategories[main]) {
                cs.errorCategories[main] = {
                    count: 0,
                    subs: {}
                };
            }
            cs.errorCategories[main].count++;
            if (sub) {
                if (!cs.errorCategories[main].subs[sub]) {
                    cs.errorCategories[main].subs[sub] = 0;
                }
                cs.errorCategories[main].subs[sub]++;
            }
            window.lastErrorClassification = null;
        }
        const oldAvg = cs.equityLossAvg || 0;
        const oldCount = cs.equityLossCount || 0;
        cs.equityLossAvg = ((oldAvg * oldCount) + val) / (oldCount + 1);
        cs.equityLossCount = oldCount + 1;
    } else {
        if (isBlunder) {
            stats.cubeStreakCurrent = 0;
        } else {
            stats.cubeStreakCurrent++;
            if (stats.cubeStreakCurrent > stats.cubeStreakHigh) {
                stats.cubeStreakHigh = stats.cubeStreakCurrent;
            }
        }
        cs.cubeBlunderTotal = (cs.cubeBlunderTotal || 0) + 1;
        if (isBlunder) cs.cubeBlunderCount = (cs.cubeBlunderCount || 0) + 1;
        // --- Enregistrement classification cube ---
        if (window.lastCubeClassification) {
            const {
                main,
                sub
            } = window.lastCubeClassification;
            if (!cs.cubeErrorCategories) {
                cs.cubeErrorCategories = {
                    "Minor cube optimization": {
                        count: 0,
                        subs: {}
                    },
                    "Double window error": {
                        count: 0,
                        subs: {}
                    },
                    "Take/Pass error": {
                        count: 0,
                        subs: {}
                    },
                    "Evaluation error": {
                        count: 0,
                        subs: {}
                    },
                    "Match score error": {
                        count: 0,
                        subs: {}
                    }
                };
            }
            if (!cs.cubeErrorCategories[main]) {
                cs.cubeErrorCategories[main] = {
                    count: 0,
                    subs: {}
                };
            }
            cs.cubeErrorCategories[main].count++;
            if (sub) {
                if (!cs.cubeErrorCategories[main].subs[sub]) {
                    cs.cubeErrorCategories[main].subs[sub] = 0;
                }
                cs.cubeErrorCategories[main].subs[sub]++;
            }
            window.lastCubeClassification = null;
        }
        const isCorrect = (val === 0);
        if (userRank === 'double' || userRank === 'nodouble') {
            if (userRank === 'double') {
                cs.doubleTotal++;
                if (isCorrect) cs.doubleCorrect++;
            } else {
                cs.noDoubleTotal++;
                if (isCorrect) cs.noDoubleCorrect++;
            }
            const oldAvg = cs.equityLossDoubleAvg || 0;
            const oldCount = cs.equityLossDoubleCount || 0;
            cs.equityLossDoubleAvg = ((oldAvg * oldCount) + val) / (oldCount + 1);
            cs.equityLossDoubleCount = oldCount + 1;
        } else if (userRank === 'take' || userRank === 'pass') {
            if (userRank === 'take') {
                cs.takeTotal++;
                if (isCorrect) cs.takeCorrect++;
            } else {
                cs.passTotal++;
                if (isCorrect) cs.passCorrect++;
            }
            const oldAvg = cs.equityLossTakeAvg || 0;
            const oldCount = cs.equityLossTakeCount || 0;
            cs.equityLossTakeAvg = ((oldAvg * oldCount) + val) / (oldCount + 1);
            cs.equityLossTakeCount = oldCount + 1;
        }
    }
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
    if (dailyCheckInActive && !isCube && typeof equityLossValue === 'number' && !isNaN(equityLossValue)) {
        dailyCheckInEquitySum += equityLossValue;
        dailyCheckInCollected++;
        dailyCheckInIndex++;
        dailyCheckInRemaining--;
        updateDailyCheckInCounter();
        onDailyPuzzleSubmitted();
    }
    if (isBlunder) {
        updateBlunders();
    }
    displayStats();
    checkReviewPrompt();
}

function exportStatsToJson() {
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        mbtAlert(AlertSErrorExport, 0);
        return;
    }
    try {
        stats.myPositions = loadMyPositions();
    } catch (e) {}
    const dataStr = JSON.stringify(stats, null, 2);
    const blob = new Blob([dataStr], {
        type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement('a');
    downloadLink.download = `backgammon_stats_export_${new Date().toISOString().slice(0, 10)}.json`;
    downloadLink.href = url;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(url);
}

function importStatsFromJson() {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/json';
    fileInput.onchange = (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                let importedStats = JSON.parse(e.target.result);
                if (typeof importedStats !== 'object' || importedStats === null) return;
                ['opening', 'middle', 'bearoff', 'money', 'match5', 'match11'].forEach(k => {
                    if (!importedStats[k]) {
                        if (['money', 'match5', 'match11'].includes(k)) {
                            importedStats[k] = {
                                doubleTotal: 0,
                                doubleCorrect: 0,
                                noDoubleTotal: 0,
                                noDoubleCorrect: 0,
                                takeTotal: 0,
                                takeCorrect: 0,
                                passTotal: 0,
                                passCorrect: 0,
                                equityLossDoubleAvg: 0,
                                equityLossDoubleCount: 0,
                                equityLossTakeAvg: 0,
                                equityLossTakeCount: 0,
                                cubeBlunderCount: 0,
                                cubeBlunderTotal: 0,
                                cubeErrorCategories: {
                                    "Minor cube optimization": {
                                        count: 0,
                                        subs: {}
                                    },
                                    "Double window error": {
                                        count: 0,
                                        subs: {}
                                    },
                                    "Take/Pass error": {
                                        count: 0,
                                        subs: {}
                                    },
                                    "Evaluation error": {
                                        count: 0,
                                        subs: {}
                                    },
                                    "Match score error": {
                                        count: 0,
                                        subs: {}
                                    }
                                }
                            };
                        } else {
                            importedStats[k] = {
                                totalRunsPlayed: 0,
                                rankCounts: new Array(11).fill(0),
                                equityLossAvg: 0,
                                equityLossCount: 0,
                                totalrunplayedblunder: 0,
                                amountblunder: 0
                            };
                        }
                    } else {
                        Object.keys(importedStats[k]).forEach(prop => {
                            if (typeof importedStats[k][prop] === 'number' && isNaN(importedStats[k][prop])) {
                                importedStats[k][prop] = 0;
                            }
                        });
                        // Rétrocompatibilité : cubeErrorCategories absent des anciens exports
                        if (['money', 'match5', 'match11'].includes(k) && !importedStats[k].cubeErrorCategories) {
                            importedStats[k].cubeErrorCategories = {
                                "Minor cube optimization": {
                                    count: 0,
                                    subs: {}
                                },
                                "Double window error": {
                                    count: 0,
                                    subs: {}
                                },
                                "Take/Pass error": {
                                    count: 0,
                                    subs: {}
                                },
                                "Evaluation error": {
                                    count: 0,
                                    subs: {}
                                },
                                "Match score error": {
                                    count: 0,
                                    subs: {}
                                }
                            };
                        }
                    }
                });
                importedStats.checkerStreakCurrent = Number(importedStats.checkerStreakCurrent) || 0;
                importedStats.checkerStreakHigh = Number(importedStats.checkerStreakHigh) || 0;
                importedStats.cubeStreakCurrent = Number(importedStats.cubeStreakCurrent) || 0;
                importedStats.cubeStreakHigh = Number(importedStats.cubeStreakHigh) || 0;
                if (importedStats.checkerBlunderLogs) {
                    importedStats.checkerBlunderLogs = importedStats.checkerBlunderLogs.map(log => {
                        let p = log.split(" / ");
                        if (p.length === 3) return `${p[0]} / ${p[1]} / N/A / 0 / ${p[2]}`;
                        return log;
                    });
                }
                if (importedStats.cubeBlunderLogs) {
                    importedStats.cubeBlunderLogs = importedStats.cubeBlunderLogs.map(log => {
                        let p = log.split(" / ");
                        if (p.length === 4) return `${p[0]} / ${p[1]} / ${p[2]} / 0 / 0 / 0 / 0 / ${p[3]}`;
                        if (p.length === 5) return `${p[0]} / ${p[1]} / ${p[2]} / ${p[3]} / 0 / 0 / 0 / ${p[4]}`;
                        return log;
                    });
                }
                if (!importedStats.dailyCheckInLogs) {
                    importedStats.dailyCheckInLogs = [];
                } else {
                    importedStats.dailyCheckInLogs = importedStats.dailyCheckInLogs.filter(entry => {
                        return entry && typeof entry.date === 'string';
                    }).slice(0, 40);
                }
                if (!importedStats.dailyCheckInLastAttempt) {
                    importedStats.dailyCheckInLastAttempt = '';
                }
                if (importedStats.myPositions !== undefined) {
                    importMyPositions(importedStats.myPositions);
                    delete importedStats.myPositions;
                }
                localStorage.setItem(STATS_KEY, JSON.stringify(importedStats));
                displayStats();
                mbtAlert(AlertSSuccessImport, 0);
            } catch (error) {
                mbtAlert(AlertSErrorImportTwo, 0);
            }
        };
        reader.readAsText(file);
    };
    fileInput.click();
}
async function FusionStatsJson() {
    const confirmed = await mbtAlert(AlertFusionConfirm, 1);
    if (!confirmed) return;
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/json';
    fileInput.onchange = (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                let imported;
                try {
                    imported = JSON.parse(e.target.result);
                } catch (_) {
                    mbtAlert(AlertSErrorImportOne, 0);
                    return;
                }
                if (typeof imported !== 'object' || imported === null) {
                    mbtAlert(AlertSErrorImportOne, 0);
                    return;
                }
                const knownKeys = ['opening', 'middle', 'bearoff', 'money', 'match5', 'match11',
                    'checkerBlunderLogs', 'cubeBlunderLogs', 'dailyCheckInLogs'
                ];
                const hasAny = knownKeys.some(k => k in imported);
                if (!hasAny) {
                    mbtAlert(AlertSErrorImportOne, 0);
                    return;
                }
                let current;
                try {
                    const stored = localStorage.getItem(STATS_KEY);
                    current = stored ? JSON.parse(stored) : getInitialStats();
                } catch (_) {
                    current = getInitialStats();
                }

                function weightedAvg(avg1, count1, avg2, count2) {
                    const c1 = count1 || 0;
                    const c2 = count2 || 0;
                    if (c1 + c2 === 0) return 0;
                    return ((avg1 || 0) * c1 + (avg2 || 0) * c2) / (c1 + c2);
                }

                function mergeErrorCategories(dest, src) {
                    if (!src || typeof src !== 'object') return dest;
                    dest = dest || {};
                    Object.entries(src).forEach(([cat, data]) => {
                        if (!dest[cat]) dest[cat] = {
                            count: 0,
                            subs: {}
                        };
                        dest[cat].count = (dest[cat].count || 0) + (data.count || 0);
                        const subs = data.subs || {};
                        Object.entries(subs).forEach(([sub, cnt]) => {
                            dest[cat].subs[sub] = (dest[cat].subs[sub] || 0) + (cnt || 0);
                        });
                    });
                    return dest;
                }
                ['opening', 'middle', 'bearoff'].forEach(phase => {
                    const cur = current[phase] || getInitialStats()[phase];
                    const imp = imported[phase];
                    if (!imp) {
                        current[phase] = cur;
                        return;
                    }
                    const ranksCur = cur.rankCounts || new Array(11).fill(0);
                    const ranksImp = imp.rankCounts || new Array(11).fill(0);
                    cur.rankCounts = ranksCur.map((v, i) => (v || 0) + (ranksImp[i] || 0));
                    cur.equityLossAvg = weightedAvg(
                        cur.equityLossAvg, cur.equityLossCount,
                        imp.equityLossAvg, imp.equityLossCount
                    );
                    cur.equityLossCount = (cur.equityLossCount || 0) + (imp.equityLossCount || 0);
                    cur.totalRunsPlayed = (cur.totalRunsPlayed || 0) + (imp.totalRunsPlayed || 0);
                    cur.totalrunplayedblunder = (cur.totalrunplayedblunder || 0) + (imp.totalrunplayedblunder || 0);
                    cur.amountblunder = (cur.amountblunder || 0) + (imp.amountblunder || 0);
                    cur.errorCategories = mergeErrorCategories(cur.errorCategories, imp.errorCategories);
                    current[phase] = cur;
                });
                ['money', 'match5', 'match11'].forEach(key => {
                    const cur = current[key] || getInitialStats()[key];
                    const imp = imported[key];
                    if (!imp) {
                        current[key] = cur;
                        return;
                    }
                    ['doubleTotal', 'doubleCorrect', 'noDoubleTotal', 'noDoubleCorrect',
                        'takeTotal', 'takeCorrect', 'passTotal', 'passCorrect',
                        'cubeBlunderCount', 'cubeBlunderTotal'
                    ].forEach(prop => {
                        cur[prop] = (cur[prop] || 0) + (imp[prop] || 0);
                    });
                    cur.equityLossDoubleAvg = weightedAvg(
                        cur.equityLossDoubleAvg, cur.equityLossDoubleCount,
                        imp.equityLossDoubleAvg, imp.equityLossDoubleCount
                    );
                    cur.equityLossDoubleCount = (cur.equityLossDoubleCount || 0) + (imp.equityLossDoubleCount || 0);
                    cur.equityLossTakeAvg = weightedAvg(
                        cur.equityLossTakeAvg, cur.equityLossTakeCount,
                        imp.equityLossTakeAvg, imp.equityLossTakeCount
                    );
                    cur.equityLossTakeCount = (cur.equityLossTakeCount || 0) + (imp.equityLossTakeCount || 0);
                    cur.cubeErrorCategories = mergeErrorCategories(cur.cubeErrorCategories, imp.cubeErrorCategories);
                    current[key] = cur;
                });

                if (imported.pipTraining) {
                    if (!current.pipTraining) {
                        current.pipTraining = {
                            gnubgTotal: 0,
                            gnubgCorrect: 0,
                            gnubgGapSum: 0,
                            gnubgAccuracySum: 0,
                            gnubgDiffSum: 0,
                            meTotal: 0,
                            meCorrect: 0,
                            meGapSum: 0,
                            meAccuracySum: 0,
                            meDiffSum: 0
                        };
                    }
                    current.pipTraining.gnubgTotal = (current.pipTraining.gnubgTotal || 0) + (imported.pipTraining.gnubgTotal || 0);
                    current.pipTraining.gnubgCorrect = (current.pipTraining.gnubgCorrect || 0) + (imported.pipTraining.gnubgCorrect || 0);
                    current.pipTraining.gnubgGapSum = (current.pipTraining.gnubgGapSum || 0) + (imported.pipTraining.gnubgGapSum || 0);
                    current.pipTraining.gnubgAccuracySum = (current.pipTraining.gnubgAccuracySum || 0) + (imported.pipTraining.gnubgAccuracySum || 0);
                    current.pipTraining.gnubgDiffSum = (current.pipTraining.gnubgDiffSum || 0) + (imported.pipTraining.gnubgDiffSum || 0);
                    current.pipTraining.meTotal = (current.pipTraining.meTotal || 0) + (imported.pipTraining.meTotal || 0);
                    current.pipTraining.meCorrect = (current.pipTraining.meCorrect || 0) + (imported.pipTraining.meCorrect || 0);
                    current.pipTraining.meGapSum = (current.pipTraining.meGapSum || 0) + (imported.pipTraining.meGapSum || 0);
                    current.pipTraining.meAccuracySum = (current.pipTraining.meAccuracySum || 0) + (imported.pipTraining.meAccuracySum || 0);
                    current.pipTraining.meDiffSum = (current.pipTraining.meDiffSum || 0) + (imported.pipTraining.meDiffSum || 0);
                }
                if (imported.relativePipTraining) {
                    if (!current.relativePipTraining) {
                        current.relativePipTraining = {
                            total: 0,
                            correct: 0,
                            gapSum: 0,
                            accuracySum: 0,
                            diffSum: 0
                        };
                    }
                    current.relativePipTraining.total = (current.relativePipTraining.total || 0) + (imported.relativePipTraining.total || 0);
                    current.relativePipTraining.correct = (current.relativePipTraining.correct || 0) + (imported.relativePipTraining.correct || 0);
                    current.relativePipTraining.gapSum = (current.relativePipTraining.gapSum || 0) + (imported.relativePipTraining.gapSum || 0);
                    current.relativePipTraining.accuracySum = (current.relativePipTraining.accuracySum || 0) + (imported.relativePipTraining.accuracySum || 0);
                    current.relativePipTraining.diffSum = (current.relativePipTraining.diffSum || 0) + (imported.relativePipTraining.diffSum || 0);
                }
                if (imported.gainTraining) {
                    if (!current.gainTraining) {
                        current.gainTraining = {
                            winTotal: 0,
                            winCorrect: 0,
                            winDiffSum: 0,
                            winGapSum: 0,
                            gammonTotal: 0,
                            gammonCorrect: 0,
                            gammonDiffSum: 0,
                            gammonGapSum: 0,
                            backgammonTotal: 0,
                            backgammonCorrect: 0,
                            backgammonDiffSum: 0,
                            backgammonGapSum: 0
                        };
                    }
                    ['winTotal', 'winCorrect', 'winDiffSum', 'winGapSum', 'gammonTotal', 'gammonCorrect', 'gammonDiffSum', 'gammonGapSum', 'backgammonTotal', 'backgammonCorrect', 'backgammonDiffSum', 'backgammonGapSum'].forEach(k => {
                        current.gainTraining[k] = (current.gainTraining[k] || 0) + (imported.gainTraining[k] || 0);
                    });
                }




                current.checkerStreakCurrent = Math.max(
                    current.checkerStreakCurrent || 0,
                    imported.checkerStreakCurrent || 0
                );
                current.checkerStreakHigh = Math.max(
                    current.checkerStreakHigh || 0,
                    imported.checkerStreakHigh || 0
                );
                current.cubeStreakCurrent = Math.max(
                    current.cubeStreakCurrent || 0,
                    imported.cubeStreakCurrent || 0
                );
                current.cubeStreakHigh = Math.max(
                    current.cubeStreakHigh || 0,
                    imported.cubeStreakHigh || 0
                );

                function parseBlunderDate(logStr, dateFieldIndex) {
                    try {
                        const parts = logStr.split(' / ');
                        const dateStr = parts[dateFieldIndex].trim();
                        const [datePart, timePart] = dateStr.split(' - ');
                        const [day, month, year] = datePart.split('/');
                        const [hour, minute] = timePart.replace('h', ':').split(':');
                        return new Date(year, month - 1, day, hour, minute, 0).getTime();
                    } catch (_) {
                        return 0;
                    }
                }

                function mergeBlunderLogs(curLogs, impLogs, dateFieldIndex) {
                    const cur = Array.isArray(curLogs) ? curLogs : [];
                    const imp = Array.isArray(impLogs) ? impLogs : [];
                    const seen = new Set();
                    const all = [];
                    [...cur, ...imp].forEach(log => {
                        if (!seen.has(log)) {
                            seen.add(log);
                            all.push(log);
                        }
                    });
                    all.sort((a, b) => parseBlunderDate(a, dateFieldIndex) - parseBlunderDate(b, dateFieldIndex));
                    return all.slice(-100);
                }
                current.checkerBlunderLogs = mergeBlunderLogs(
                    current.checkerBlunderLogs,
                    imported.checkerBlunderLogs,
                    4
                );
                current.cubeBlunderLogs = mergeBlunderLogs(
                    current.cubeBlunderLogs,
                    imported.cubeBlunderLogs,
                    7
                );
                const currentDates = new Set(
                    (current.dailyCheckInLogs || []).map(e => e.date)
                );
                const toAdd = (imported.dailyCheckInLogs || []).filter(e => {
                    return e && typeof e.date === 'string' && !currentDates.has(e.date);
                });

                function parseDailyDate(dateStr) {
                    try {
                        const [day, month, year] = dateStr.split('/');
                        return new Date(year, month - 1, day).getTime();
                    } catch (_) {
                        return 0;
                    }
                }
                const mergedDaily = [...(current.dailyCheckInLogs || []), ...toAdd];
                mergedDaily.sort((a, b) => parseDailyDate(b.date) - parseDailyDate(a.date));
                current.dailyCheckInLogs = mergedDaily;
                const lastCur = parseDailyDate(current.dailyCheckInLastAttempt || '');
                const lastImp = parseDailyDate(imported.dailyCheckInLastAttempt || '');
                if (lastImp > lastCur) {
                    current.dailyCheckInLastAttempt = imported.dailyCheckInLastAttempt;
                }
                try {
                    localStorage.setItem(STATS_KEY, JSON.stringify(current));
                } catch (_) {
                    mbtAlert(AlertSErrorImportOne, 0);
                    return;
                }
                displayStats();
                displayDailyCheckIn();
                displayBlunders();
                updateBlunderBadge();
                mbtAlert(AlertSSuccessImport, 0);

            } catch (error) {
                mbtAlert(AlertSErrorImportOne, 0);
            }
        };
        reader.readAsText(file);
    };
    fileInput.click();
}
async function clearStats() {
    const confirmReset = await mbtAlert(AlertSReset, 1);
    if (confirmReset) {
        try {
            localStorage.removeItem(STATS_KEY);
        } catch (e) {}
        displayStats();
    }
}
displayStats();

// **********
// ER Grade
// **********
function updateOverallRating() {
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    let weightedSum = 0;
    let totalGamesCount = 0;
    if (IsItCube === 0) {
        // --- MODE CHECKERPLAY ---
        ['opening', 'middle', 'bearoff'].forEach(key => {
            const cs = stats[key] || {
                equityLossCount: 0,
                equityLossAvg: 0
            };
            const validCount = (cs.equityLossCount !== undefined && cs.equityLossCount > 0) ?
                cs.equityLossCount :
                (cs.totalRunsPlayed || 0);
            weightedSum += validCount * (cs.equityLossAvg || 0);
            totalGamesCount += validCount;
        });
    } else {
        // --- MODE CUBE ---
        ['money', 'match5', 'match11'].forEach(key => {
            const cs = stats[key] || {
                equityLossDoubleCount: 0,
                equityLossDoubleAvg: 0,
                equityLossTakeCount: 0,
                equityLossTakeAvg: 0
            };
            const validDoubleCount = (cs.equityLossDoubleCount !== undefined && cs.equityLossDoubleCount > 0) ?
                cs.equityLossDoubleCount :
                ((cs.doubleTotal || 0) + (cs.noDoubleTotal || 0));
            const validTakeCount = (cs.equityLossTakeCount !== undefined && cs.equityLossTakeCount > 0) ?
                cs.equityLossTakeCount :
                ((cs.takeTotal || 0) + (cs.passTotal || 0));
            weightedSum += (validDoubleCount * (cs.equityLossDoubleAvg || 0)) + (validTakeCount * (cs.equityLossTakeAvg || 0));
            totalGamesCount += validDoubleCount + validTakeCount;
        });
    }
    let totalGamesCountMinus = 100 - totalGamesCount;
    const gradeDiv = document.querySelector('.grade');
    if (gradeDiv) {
        const existingSpan = gradeDiv.querySelector('span');
        if (existingSpan) existingSpan.remove();
    }
    const statusElement = document.getElementById("status");
    if (totalGamesCount < 100) {
        if (statusElement) {
            statusElement.innerHTML = totalGamesCount === 0 ? TextPlay : TextSoon + totalGamesCountMinus + TextSoon2;
        }
        return;
    }
    let finalErrorIndex = 0;
    let finalErrorIndex2 = 0;
    const globalAvg = weightedSum / totalGamesCount;
    finalErrorIndex = Math.round(Math.abs(globalAvg * 250) * 100) / 100;
    finalErrorIndex2 = Math.round(Math.abs(globalAvg * 250) * 2);
    if (finalErrorIndex > MAX_RATING_SLOT) finalErrorIndex = MAX_RATING_SLOT;
    if (gradeDiv) {
        const targetDiv = gradeDiv.querySelector(`[data-num="${finalErrorIndex2}"]`) || gradeDiv.querySelector(`[data-num="${MAX_RATING_SLOT}"]`);
        if (targetDiv) {
            const newSpan = document.createElement('span');
            newSpan.innerHTML = '&nbsp;';
            targetDiv.appendChild(newSpan);
        }
    }
    if (statusElement) {
        let rank = "";
        if (finalErrorIndex <= 1) rank = TextRobot;
        else if (finalErrorIndex <= 4) rank = TextWorld;
        else if (finalErrorIndex <= 7) rank = TextExpert;
        else if (finalErrorIndex <= 11) rank = TextAdvancedP;
        else if (finalErrorIndex <= 16) rank = TextAdvanced;
        else if (finalErrorIndex <= 22) rank = TextInter;
        else rank = TextBegin;
        let statusMessage = TextER + finalErrorIndex.toFixed(2) + ", " + rank;
        statusElement.innerHTML = statusMessage;
    }
}

// ##############
// ### SIMULATION ###
// ##############

// *****************
// Dés CheckerPlay
// *****************
function parseDicemoves(output) {
    const diceListMatch = output.match(/=> dicerolls 50\n([\s\S]*)/);
    if (!diceListMatch) return [];
    const diceList = diceListMatch[1];
    const matches = diceList.match(/(\d\s\d)/g);
    if (!matches) return [];
    const dice = matches.map(d => d.trim().replace(/\s/g, '')).filter(d => d.length === 2);
    while (dice.length && dice[0][0] === dice[0][1]) {
        dice.shift();
    }
    return dice;
}

function updateDiceDisplay(diceContainerSelector, diceValue) {
    const container = document.querySelector(diceContainerSelector);
    if (!container) return;
    for (let i = 1; i <= 6; i++) {
        const dotElement = container.querySelector('.d_' + (i === 1 ? 'one' : i === 2 ? 'two' : i === 3 ? 'three' : i === 4 ? 'four' : i === 5 ? 'five' : 'six'));
        if (dotElement) {
            dotElement.style.display = (i === diceValue) ? 'grid' : 'none';
        }
    }
}

function hideAllDiceDots() {
    const diceContainers = ['.dice1', '.dice2'];
    const dotClasses = ['d_one', 'd_two', 'd_three', 'd_four', 'd_five', 'd_six'];
    diceContainers.forEach(selector => {
        const container = document.querySelector(selector);
        if (container) {
            dotClasses.forEach(dotClass => {
                const dotElement = container.querySelector('.' + dotClass);
                if (dotElement) {
                    dotElement.style.display = 'none';
                }
            });
        }
    });
}

// ******************
// Hints CheckerPlay
// ******************
let rawHintsForEquity = [];
const getPointValue = (point) => {
    if (point === 'BAR') return 25;
    if (point === 'OFF') return 0;
    return parseInt(point, 10);
};

function normalizeMove(moveString) {
    const cleanedString = moveString.trim().toUpperCase();
    let allMoves = [];
    const stringWithoutAsterisks = cleanedString.replace(/\*/g, '');
    const blocks = stringWithoutAsterisks.split(/\s+/).filter(b => b.length > 0);
    for (const block of blocks) {
        const sequentialParser = /^([1-9]|1[0-9]|2[0-4]|BAR)\/((?:[1-9]|1[0-9]|2[0-4]|OFF)\/)*((?:[1-9]|1[0-9]|2[0-4]|OFF))(?:\((\d)\))?$/i;
        const match = block.match(sequentialParser);
        if (match) {
            const startPoint = match[1];
            const intermediateAndEndPoints = match[2] ? (match[2] + match[3]).split('/').filter(p => p.length > 0) : [match[3]];
            const count = parseInt(match[4] || '1', 10);
            let currentStart = startPoint;
            let sequentialMoves = [];
            for (let i = 0; i < intermediateAndEndPoints.length; i++) {
                const currentEnd = intermediateAndEndPoints[i];
                sequentialMoves.push(currentStart + '/' + currentEnd);
                currentStart = currentEnd;
            }
            for (let j = 0; j < count; j++) {
                allMoves.push(...sequentialMoves);
            }
        } else {
            allMoves.push(block);
        }
    }
    allMoves.sort((a, b) => {
        const [startA, endA] = a.split('/');
        const [startB, endB] = b.split('/');
        const sortStartA = getPointValue(startA);
        const sortStartB = getPointValue(startB);
        if (sortStartA !== sortStartB) {
            return sortStartB - sortStartA;
        }
        const sortEndA = getPointValue(endA);
        const sortEndB = getPointValue(endB);
        return sortEndB - sortEndA;
    });
    return allMoves.join(' ');
}

function parseMoveToArrowPairs(moveString) {
    if (!moveString || typeof moveString !== "string") return [];
    const cleaned = moveString.replace(/\*/g, '').trim();
    const normalized = normalizeMove(cleaned);
    if (!normalized) return [];
    const pairs = [];
    normalized.split(/\s+/).forEach(segment => {
        const parts = segment.split('/');
        if (parts.length !== 2) return;
        const [fromRaw, toRaw] = parts;
        const from = (fromRaw === 'BAR') ? (lastTurnMBT === 1 ? 0 : 25) : parseInt(fromRaw, 10);
        const to = (toRaw === 'OFF') ? 'OFF' : parseInt(toRaw, 10);
        if (isNaN(from)) return;
        if (to !== 'OFF' && isNaN(to)) return;
        pairs.push({
            from,
            to
        });
    });
    return pairs;
}

function showHintArrows(index, keepTutor) {
    if (!keepTutor) renderTutor(index);
    if (!showHintArrowsSetting) return;
    const item = rawHintsForEquity && rawHintsForEquity[index];
    if (!item) return;
    activeHintArrowMoves = parseMoveToArrowPairs(item.move);
    document.querySelectorAll('#hintsListContent .hint-move-row b').forEach(b => b.classList.remove('hint-active-number'));
    const activeRow = document.querySelector('#hintsListContent .hint-move-row[data-hint-index="' + index + '"] b');
    if (activeRow) activeRow.classList.add('hint-active-number');
    drawBoardWithHighlight();
}

// **********
// Tutor: explain why the best move is better
// ******************
// focusIndex: hint row to explain (0 = best). null = explain the user's own move.
function renderTutor(focusIndex) {
    const panel = document.getElementById('tutorPanel');
    if (!panel || !window.BGTutor || !rawHintsForEquity || !rawHintsForEquity.length) return;
    try {
        const ex = BGTutor.explain({
            positionId: window.positionID,
            hints: rawHintsForEquity,
            userMove: window.lastUserMove,
            userRank: lastUserRank,
            focusIndex: focusIndex
        });
        if (!ex) {
            panel.innerHTML = '';
            return;
        }
        const label = (i) => normalizedComparisonHints[i] || (rawHintsForEquity[i] && rawHintsForEquity[i].move) || '';
        ex.bestMoveLabel = label(0);
        if (ex.rank > 0) ex.otherLabel = label(ex.rank - 1);
        const userFound = ex.mode === 'correct' && lastUserRank === 1;
        panel.innerHTML = BGTutor.renderHtml(ex, { userMove: userFound }) +
            '<p class="tutor-hint-tip">Tap any move below to see why it ranks where it does.</p>';
    } catch (e) {
        console.error('Tutor failed', e);
        panel.innerHTML = '';
    }
}

function parseBestMove(hintOutput) {
    if (!hintOutput) return null;
    const bestMoveLineMatch = hintOutput.match(/^\s+1\. Cubeful [0-9]-ply\s+(.*?)\s+Eq\.:/m);
    if (bestMoveLineMatch && bestMoveLineMatch[1]) {
        return bestMoveLineMatch[1].trim();
    }
    return null;
}

function parseHintMoves(output) {
    const movePattern = /^\s*(\d+)\.\s+Cubeful\s+(\d+)-ply\s+\*?\s*(.*?)\s{2,}Eq\.\s*:\s*([+-]?\d+\.\d+)(?:\s*\(([^)]+)\))?\n\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+-\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/gm;
    const cleanMoves = [];
    let match;
    while ((match = movePattern.exec(output)) !== null) {
        const ply = match[2].trim();
        const moveString = match[3].trim();
        const eqMain = match[4].trim();
        const eqParen = match[5] ? match[5].trim() : "0";
        cleanMoves.push({
            move: moveString,
            ply: ply,
            eqmain: eqMain,
            eq: eqParen,
            MeWin: parseFloat(match[6]),
            MeGam: parseFloat(match[7]),
            MeBack: parseFloat(match[8]),
            AdWin: parseFloat(match[9]),
            AdGam: parseFloat(match[10]),
            AdBack: parseFloat(match[11])
        });
    }
    return cleanMoves;
}
let normalizedComparisonHints = [];
let fullproba;

function displayMoveHints(rawHints) {
    const hintsSpan = document.getElementById("move_hints");
    if (!hintsSpan) return;
    if (!rawHints || (rawHints.length <= 1 && customplay === 0 && IsItPip === 0)) {
        if (IsItMix === 1) {
            window.setTimeout(lastMixWasCube ? runSimulationcube : runSimulation, 2);
        } else {
            window.setTimeout(runSimulation, 100);
        }
        return;
    }
    const storedLang = localStorage.getItem('langPref');
    if (storedLang && ['tr'].includes(storedLang.toLowerCase())) {
        percentBef = "%";
        percentAft = "";
    }
    let htmlList = "";
    const limit = Math.min(10, rawHints.length);
    normalizedComparisonHints = [];
    rawHintsForEquity = [];
    for (let i = 0; i < limit; i++) {
        const item = rawHints[i];
        if (!item || typeof item.move !== "string") continue;
        const hasAsterisk = item.move.includes('*');
        const moveWithoutAsterisks = item.move.replace(/\*/g, '').trim();
        const condensedHint = condenseMove(moveWithoutAsterisks);
        const baseNormalizedHint = normalizeMove(condensedHint);
        let normalizedHint = baseNormalizedHint;
        if (hasAsterisk) {
            const blocks = item.move.split(' ');
            const hitPairs = [];
            blocks.forEach(block => {
                if (!block.includes('*')) return;
                const cleanBlock = block.replace(/\(\d\)/, '');
                const parts = cleanBlock.replace(/\*/g, '').split('/');
                if (parts.length >= 2) {
                    const start = parts[0];
                    const end = parts[parts.length - 1];
                    hitPairs.push({
                        start,
                        end
                    });
                }
            });
            if (hitPairs.length > 0) {
                hitPairs.forEach(pair => {
                    const pairReg = new RegExp("((?<=^| )" + pair.start + "\\/" + pair.end + ")(?!\\*)", "i");
                    normalizedHint = normalizedHint.replace(pairReg, "$1*");
                });
            } else {
                normalizedHint += '*';
            }
        }
        normalizedHint = normalizedHint.replace(/\*(\d+)/g, '$1*');
        normalizedComparisonHints.push(normalizedHint);
        rawHintsForEquity.push(item);
        if (item.eq === '0') {
            item.eq = "0.000";
        }
        const displayMove = normalizedHint + " <i>(" + item.ply + "-ply:" + item.eq + ")</i>";
        if (showprobas === 2) {
            fullproba = "<u>" + item.MeWin + " " + item.MeGam + " " + item.MeBack + " - " + item.AdWin + " " + item.AdGam + " " + item.AdBack + " (" + item.eqmain + ")</br></u>";
        } else if (showprobas === 1) {
            fullproba = "<u>Win:" + percentBef + (item.MeWin * 100).toFixed(1) + percentAft + " · G:" + percentBef + (item.MeGam * 100).toFixed(1) + percentAft + " · BG:" + percentBef + (item.MeBack * 100).toFixed(1) + percentAft + " [Eq:" + item.eqmain + "]</br></u>";
        } else {
            fullproba = "";
        }
        htmlList += "<div class=\"hint-move-row\" data-hint-index=\"" + i + "\" onclick=\"showHintArrows(" + i + ")\"><b>" + (i + 1) + ".</b> " + displayMove + "</br>" + fullproba + "</div>";
    }
    hintsSpan.innerHTML = htmlList;
}

function condenseMove(moveString) {
    if (!moveString || typeof moveString !== "string") return moveString;
    let normalizedString = moveString.trim().toUpperCase().replace(/\*/g, '').replace(/\s+/g, ' ');
    const separatedString = normalizedString.replace(/(?:[0-9A-Z]+\/){2,}[0-9A-Z]+/g, (chain) => {
        const points = chain.split('/');
        const pairs = [];
        for (let i = 0; i < points.length - 1; i++) {
            pairs.push(points[i] + '/' + points[i + 1]);
        }
        return pairs.join(' ');
    });
    const blocks = separatedString.split(/\s+/).filter(b => b.length > 0);
    if (blocks.length === 0) return "";
    const pairs = blocks.map(b => {
        const parts = b.split('/');
        if (parts.length !== 2) {
            return {
                start: null,
                end: null,
                raw: b
            };
        }
        return {
            start: parts[0],
            end: parts[1],
            raw: b
        };
    }).filter(p => p.start !== null);
    if (pairs.length <= 1) {
        return blocks.join(" ");
    }

    function permutations(arr) {
        const res = [];
        const used = Array(arr.length).fill(false);
        const cur = [];

        function dfs() {
            if (cur.length === arr.length) {
                res.push(cur.slice());
                return;
            }
            for (let i = 0; i < arr.length; i++) {
                if (used[i]) continue;
                used[i] = true;
                cur.push(arr[i]);
                dfs();
                cur.pop();
                used[i] = false;
            }
        }
        dfs();
        return res;
    }
    const idxs = pairs.map((_, i) => i);
    const perms = permutations(idxs);
    let bestChains = null;
    let bestScore = -1;
    for (const perm of perms) {
        const chains = [];
        let i = 0;
        while (i < perm.length) {
            const startIdx = perm[i];
            let curStart = pairs[startIdx].start;
            let curEnd = pairs[startIdx].end;
            let len = 1;
            let j = i + 1;
            while (j < perm.length) {
                const nextIdx = perm[j];
                const next = pairs[nextIdx];
                if (next.start === curEnd) {
                    curEnd = next.end;
                    len++;
                    j++;
                } else {
                    break;
                }
            }
            chains.push({
                start: curStart,
                end: curEnd,
                len
            });
            i = j;
        }
        const score = chains.reduce((s, c) => s + Math.max(0, c.len - 1), 0);
        if (score > bestScore) {
            bestScore = score;
            bestChains = chains;
            if (bestScore === pairs.length - 1) break;
        }
    }
    if (!bestChains || bestChains.length === 0) {
        return blocks.join(" ");
    }
    bestChains.sort((a, b) => {
        const sa = getPointValue(a.start);
        const sb = getPointValue(b.start);
        if (sa !== sb) return sb - sa;
        const ea = getPointValue(a.end);
        const eb = getPointValue(b.end);
        return eb - ea;
    });
    const result = bestChains.map(c => `${c.start}/${c.end}`).join(" ");
    return result;
}

function countMoves(moveString) {
    if (!moveString) return 0;
    return moveString.toUpperCase().trim().split(/\s+/).filter(m => m.includes('/')).length;
}

// ************************
// Simulation CheckerPlay
// ************************
let diceSequence = [];
let diceIndex = 0;
let customplay = 0;
let dailyCheckInActive = false;
let dailyCheckInRemaining = 0;
let dailyCheckInCollected = 0;
let dailyCheckInTotal = 20;
let dailyCheckInEquitySum = 0;
let dailyCheckInIndex = 0;
let dailyCheckInSavedGameType = 1;
let dailyCheckInSavedMatchType = 1;
let DAILY_SEQUENCE = [
    true, true, true, true, false,
    true, true, true, true, false,
    true, true, true, true, false,
    true, true, true, true, false
];
let finalDice1 = 0;
let finalDice2 = 0;
let finalDice11 = 0;
let finalDice12 = 0;
let runplies = 3;
let gameSettings = 0;
let finalEquityLoss = 0;

function clearMoveHints() {
    hideAllDiceDots();
    activeHintArrowMoves = null;
    const hintsSpan = document.getElementById("move_hints");
    if (hintsSpan) {
        hintsSpan.innerHTML = "";
    }
    const dice1Span = document.getElementById("dice-1-final");
    if (dice1Span) {
        dice1Span.innerHTML = "";
    }
    const dice2Span = document.getElementById("dice-2-final");
    if (dice2Span) {
        dice2Span.innerHTML = "";
    }
    const run_anwserSpan = document.getElementById("run_anwser");
    if (run_anwserSpan) {
        run_anwserSpan.innerHTML = TextWait;
    }
    if (IsItPip === 1) {
        if (showPipGuess) {
            showPipGuessRow();
            disablePipKeyboardButtons();
        } else if (gainGuessMode !== 'off') {
            showGainGuessRow();
            disableGainKeyboardButtons();
        }
        document.getElementById('result_pip').style.display = 'none';
        document.getElementById('result_text').style.display = 'flex';
    }
    const command_textSpan = document.getElementById("command_text");
    if (command_textSpan) {
        command_textSpan.value = "";
    }
}

function isSomebodyTop(fullOutput) {
    const startMarker = '=> copy';
    const marker13 = '+13-';
    const marker12 = '+12-';
    const startIndex = fullOutput.lastIndexOf(startMarker);
    if (startIndex === -1) {
        return false;
    }
    const remainingOutput = fullOutput.substring(startIndex + startMarker.length);
    const index13 = remainingOutput.indexOf(marker13);
    const index12 = remainingOutput.indexOf(marker12);
    if (index13 === -1 || index12 === -1) {
        return false;
    }
    return index12 < index13;
}
let currentReplayData = null;

function runSimulation() {
    navContext = null;
    updateNavArrows();
    SequenceTimeMove = (speedMode || playerlevel === 2 || playerlevel === 3) ? 0 : 30;
    if (IsItMix === 1 || dailyCheckInActive) {
        ['virtual-keyboard', 'virtual-keyboardcube', 'dice1cube', 'cubeMatch', 'dice1top', 'dice2top', 'command_text'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '0';
        });
    }
    trackActiveSession();
    applyOrientationForNewPuzzle();
    moveDraft.from = null;
    moveDraft.moves = [];
    updateCommandText();
    setSubmitButtonState(true);
    clearMoveHints();
    setSubmitMode();
    document.getElementById('mbt-button').disabled = true;
    document.getElementById('submitko').disabled = true;
    document.getElementById('run_simulation').disabled = true;
    document.getElementById('single-gametype-selector').disabled = true;
    document.querySelector('button[data-key="clear"]').disabled = false;
    document.getElementById('gamelist').disabled = true;
    document.getElementById('hintslist').disabled = true;
    document.getElementById('gnubg_log').innerHTML = "";
    customplay = 0;
    currentReplayData = null;
    gameSettings = getGameTypeSettings();
    // --- 1. Vérifier si mode mix
    if (gameSettings.type === 'classic') {
        const nonClassicKeys = [2, 3, 4];
        const randomIndex = Math.floor(Math.random() * nonClassicKeys.length);
        const randomKey = nonClassicKeys[randomIndex];
        switch (randomKey) {
            case 2:
                gameSettings = {
                    type: 'opening',
                    min: 0,
                    max: 3
                };
                break;
            case 3:
                gameSettings = {
                    type: 'middle',
                    min: 4,
                    max: 16
                };
                break;
            case 4:
                gameSettings = {
                    type: 'bearoff',
                    min: 17,
                    max: 27
                };
                break;
        }
    }
    // --- 2. Générer un entier aléatoire dans l'intervalle [min, max]
    let MAX_STEPS = Math.floor(Math.random() * (gameSettings.max - gameSettings.min + 1)) + gameSettings.min;
    window.currentGameType = gameSettings.type;
    let currentPlayer = 'gnubg';
    let opponentPlayer = 'somebody';
    // --- 3. Démarrage de la simulation
    (async function() {
        await sequenceCommand("set evaluation chequerplay evaluation plies 1", SequenceTime);
        // --- 3.1. tirages des dés ---
        await sequenceCommand("dicerolls 50", SequenceTime);
        diceSequence = parseDicemoves(lastCommandOutput);
        diceIndex = 0;
        if (diceSequence.length < 29) {
            if (!dailyCheckInActive) document.getElementById('run_simulation').disabled = false;
            return;
        }
        // --- 3.2. Détection du premier joueur
        await sequenceCommand("new game", SequenceTime);
        await sequenceCommand("set matchlength 0", SequenceTimeMove);
        await sequenceCommand("new match", SequenceTimeMove);
        await sequenceCommand("copy", SequenceTime);
        let output = lastCommandOutput;
        if (!output) {
            if (!dailyCheckInActive) document.getElementById('run_simulation').disabled = false;
            return;
        }
        let initialRollMatch = output.match(/Rolled (\d\d)/);
        if (!initialRollMatch) {
            if (!dailyCheckInActive) document.getElementById('run_simulation').disabled = false;
            return;
        }
        if (output.includes("X: somebody") && output.includes("Rolled")) {
            currentPlayer = 'somebody';
            opponentPlayer = 'gnubg';
        } else if (output.includes("O: gnubg") && output.includes("Rolled")) {
            currentPlayer = 'gnubg';
            opponentPlayer = 'somebody';
        }
        let firstDice = initialRollMatch[1];
        // --- 3.3. boucle de jeu
        for (let step = 1; step <= MAX_STEPS; step++) {
            let currentDice;
            if (step === 1) {
                currentDice = firstDice;
            } else {
                if (diceIndex >= diceSequence.length) {
                    break;
                }
                currentDice = diceSequence[diceIndex];
                diceIndex++;
            }
            finalDice1 = parseInt(currentDice.charAt(0));
            finalDice2 = parseInt(currentDice.charAt(1));
            if (finalDice1 === 0 || isNaN(finalDice1) || finalDice1 < 1 || finalDice1 > 6) {
                finalDice1 = 1;
            }
            if (finalDice2 === 0 || isNaN(finalDice2) || finalDice2 < 1 || finalDice2 > 6) {
                finalDice2 = 1;
            }
            await sequenceCommand(`set dice ${finalDice1} ${finalDice2}`, SequenceTime);
            if (
                currentPlayer === 'somebody' &&
                levelStopProb > 0 &&
                IsItPip === 0 &&
                step >= gameSettings.min + 2
            ) {
                await sequenceCommand("hint 2", SequenceTime);
                const hint2Output = lastCommandOutput;
                const hint2Moves = parseHintMoves(hint2Output);
                if (hint2Moves && hint2Moves.length >= 2) {
                    const equityLoss = Math.abs(parseFloat(hint2Moves[1].eq) || 0);
                    const ply = parseInt(hint2Moves[0].ply);
                    if (ply >= 1 && equityLoss <= levelThresholdCP) {
                        const stepRange = Math.max(1, MAX_STEPS - (gameSettings.min + 2));
                        const progress = Math.min(1, (step - (gameSettings.min + 2)) / stepRange);
                        const dynProb = (IsItMix === 1) ?
                            1 / 3 + (2 / 3) * progress :
                            1 / 3 + (2 / 3) * progress;
                        if (Math.random() < dynProb) {
                            break;
                        }
                    }
                }
                const bestMove = parseBestMove(hint2Output);
                if (bestMove) {
                    await sequenceCommand(`move ${bestMove}`, SequenceTimeMove);
                } else if (hint2Output && hint2Output.includes("There are no legal moves.")) {
                    await sequenceCommand("move", SequenceTimeMove);
                } else {
                    await sequenceCommand("move", SequenceTimeMove);
                }
            } else {
                await sequenceCommand("hint 1", SequenceTime);
                const hintOutput = lastCommandOutput;
                const bestMove = parseBestMove(hintOutput);
                if (bestMove) {
                    await sequenceCommand(`move ${bestMove}`, SequenceTimeMove);
                } else if (hintOutput && hintOutput.includes("There are no legal moves.")) {
                    await sequenceCommand("move", SequenceTimeMove);
                } else {
                    await sequenceCommand("move", SequenceTimeMove);
                }
            }
            await sequenceCommand("", SequenceTime);
            output = lastCommandOutput;
            // gérer fin de partie
            if (output.includes("wins a single game")) {
                const temp2 = currentPlayer;
                currentPlayer = opponentPlayer;
                opponentPlayer = temp2;
                await sequenceCommand("new game", SequenceTime);
                await sequenceCommand("copy", SequenceTime);
                output = lastCommandOutput;
                const newRollMatch = output.match(/Rolled (\d\d)/);
                if (output.includes("X: somebody") && newRollMatch) {
                    currentPlayer = 'somebody';
                    opponentPlayer = 'gnubg';
                } else if (output.includes("O: gnubg") && newRollMatch) {
                    currentPlayer = 'gnubg';
                    opponentPlayer = 'somebody';
                }
                if (newRollMatch) {
                    firstDice = newRollMatch[1];
                }
                output = "";
                continue;
            }
            output = "";
        }
        // 3.4 déterminer qui est le dernier joueur
        await sequenceCommand("show turn", SequenceTime);
        const turnOutputAfterSimulation = lastCommandOutput;
        if (turnOutputAfterSimulation.includes("somebody")) {
            currentPlayer = 'somebody';
        } else if (turnOutputAfterSimulation.includes("gnubg")) {
            if (turnOutputAfterSimulation.includes("on move")) {
                // Logique de jeu du coup manquant si somebody dernier joueur
                if (diceIndex < diceSequence.length) {
                    const correctionDice = diceSequence[diceIndex];
                    const d1 = parseInt(correctionDice.charAt(0));
                    const d2 = parseInt(correctionDice.charAt(1));
                    await sequenceCommand(`set dice ${d1} ${d2}`, SequenceTime);
                    await sequenceCommand("hint 1", SequenceTime);
                    const bestMoveCorrection = parseBestMove(lastCommandOutput);
                    if (bestMoveCorrection) {
                        await sequenceCommand(`move ${bestMoveCorrection}`, SequenceTimeMove);
                    } else {
                        await sequenceCommand("move", SequenceTimeMove);
                    }
                    diceIndex++;
                }
            }
            currentPlayer = 'somebody';
        }
        currentPlayer = 'somebody';
        if (currentPlayer === 'somebody' && turnOutputAfterSimulation.includes("gnubg")) {}
        // dernière vérification de qui a le tour
        await sequenceCommand("copy", SequenceTime);
        const finalcopyOutputplayer = lastCommandOutput;
        const isSomebodyOnTop = isSomebodyTop(finalcopyOutputplayer);
        if (isSomebodyOnTop) {
            // effectue un dernier tour si toujours tour de gnu
            if (diceIndex < diceSequence.length) {
                const correctionDice = diceSequence[diceIndex];
                finalDice1 = parseInt(correctionDice.charAt(0));
                finalDice2 = parseInt(correctionDice.charAt(1));
                await sequenceCommand(`set dice ${finalDice1} ${finalDice2}`, SequenceTime);
                await sequenceCommand("hint 1", SequenceTime);
                const bestMoveCorrection = parseBestMove(lastCommandOutput);
                if (bestMoveCorrection) {
                    await sequenceCommand(`move ${bestMoveCorrection}`, SequenceTimeMove);
                } else {
                    await sequenceCommand("move", SequenceTimeMove);
                }
                diceIndex++;
                await sequenceCommand("set turn somebody", SequenceTime);
                await sequenceCommand("show turn", SequenceTime);
                const updatedTurnOutput = lastCommandOutput;
                if (updatedTurnOutput.toLowerCase().includes("somebody")) {} else {
                    await sequenceCommand("set turn somebody", SequenceTime);
                    await sequenceCommand("show turn", SequenceTime);
                }
            } else {}
        } else {}
        // --- 4. Phase finale
        if (IsItPip === 1) {
            runplies = speedMode ? 2 : 3;
            await sequenceCommand("set evaluation chequerplay evaluation plies " + runplies + " ", SequenceTime);
            await gnubgCommand("list game");
            const logElement = document.getElementById("gnubg_log");
            const contentElement2 = document.getElementById('gameListContent');
            let alertContent = logElement.innerText || logElement.textContent;
            const marker = '=> list game';
            const lastIndex = alertContent.lastIndexOf(marker);
            if (lastIndex !== -1) {
                alertContent = alertContent.substring(lastIndex + marker.length).trim();
                let lines = alertContent.split('\n');
                alertContent = lines.map(line => {
                    line = line.replace(/(\d\d|\d\s?)\s+:/g, '$1:');
                    line = line.replace(/^(Doubles to)\s+/, '$1 ');
                    let cleanedLine = line.replace(/ {5,}/, '\n');
                    cleanedLine = cleanedLine.replace(/(\d\d|\d)\s+:/g, '$1:');
                    return cleanedLine.trim();
                }).join('\n');
                alertContent = alertContent.replace(/\n?\s*\d{1,2}\s*:\s*Rolled\s*$/i, '');
            }
            const gnubgLogLines = alertContent.trim().split('\n');
            const lastGnubgLogLine = gnubgLogLines[gnubgLogLines.length - 1] || '';
            const gnubgRollMatch = lastGnubgLogLine.match(/^(\d)(\d)\s*:/);
            const lastGnubgDice1 = gnubgRollMatch ? parseInt(gnubgRollMatch[1], 10) : null;
            const lastGnubgDice2 = gnubgRollMatch ? parseInt(gnubgRollMatch[2], 10) : null;
            document.getElementById('dice-1-final').innerHTML = lastGnubgDice1 ?? "?";
            document.getElementById('dice-2-final').innerHTML = lastGnubgDice2 ?? "?";
            showOpponentDiceColor();
            if (lastGnubgDice1 && lastGnubgDice2) {
                initDice(lastGnubgDice1, lastGnubgDice2);
                const gnubgDiceHigh = Math.max(lastGnubgDice1, lastGnubgDice2);
                const gnubgDiceLow = Math.min(lastGnubgDice1, lastGnubgDice2);
                updateDiceDisplay('.dice1', gnubgDiceHigh);
                updateDiceDisplay('.dice2', gnubgDiceLow);
            } else {
                hideAllDiceDots();
            }

            await sequenceCommand("copy", SequenceTime);
            const finalcopyOutput = lastCommandOutput;
            window.lastCopyOutput = finalcopyOutput;

            const pipCountsRaw = (finalcopyOutput.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
            let pipCountsFormatted = "";
            const match = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
            if (match) {
                pipCountsFormatted = `PIP. ${getUnderlinedName("GNUbg", opponentColor)} ${match[1]} / ${getUnderlinedName(TextMe, playerColor)} ${match[2]}`;
            }

            const positionMatch = finalcopyOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
            if (positionMatch) {
                window.positionID = positionMatch[1].trim();
            }

            await sequenceCommand("eval", SequenceTime);
            const evalOutput = lastCommandOutput;
            const evalItem = extractEquityFromCubeHint(evalOutput);
            rawHintsForEquity = evalItem ? [evalItem] : [];

            if (!dailyCheckInActive) document.getElementById('run_simulation').disabled = false;
            document.getElementById('single-gametype-selector').disabled = false;
            document.getElementById('gamelist').disabled = false;
            const run_anwserSpan = document.getElementById("run_anwser");
            if (run_anwserSpan) {
                run_anwserSpan.innerHTML = TextTurn;
            }

            contentElement2.style.fontFamily = '\'Afacad Flux\'';
            contentElement2.style.whiteSpace = 'pre';
            window.lastGameListAlertContent = alertContent;
            const pipLineForDisplayChecker = showPipGuess ? 'PIP. <span class="pip-redacted-block"></span>' : pipCountsFormatted;
            contentElement2.innerHTML = pipLineForDisplayChecker + "<br/>_____________<br/><br/>" + alertContent + "<br/><button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>";
            setSubmitButtonState(false);
            lastTurnMBT = 1;
            boardReadyForInput = false;
            document.getElementById('mbt-button').disabled = false;
            document.getElementById('submitko').disabled = false;

            if (showPipGuess) {
                showPipGuessRow();
            } else if (gainGuessMode !== 'off') {
                showGainGuessRow();
            }

            ['virtual-keyboard', 'virtual-keyboardcube', 'dice1cube', 'cubeMatch', 'dice1top', 'dice2top', 'command_text'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.opacity = '1';
            });
        } else {
            runplies = speedMode ? 2 : 3;
            await sequenceCommand("set evaluation chequerplay evaluation plies " + runplies + " ", SequenceTime);
            // affectation des dés
            if (diceIndex < diceSequence.length) {
                const finalHintDice = diceSequence[diceIndex];
                finalDice1 = parseInt(finalHintDice.charAt(0));
                finalDice2 = parseInt(finalHintDice.charAt(1));
                await sequenceCommand(`set dice ${finalDice1} ${finalDice2}`, SequenceTime);
                document.getElementById('dice-1-final').innerHTML = finalDice1;
                document.getElementById('dice-2-final').innerHTML = finalDice2;
                const finalDicePlus = finalDice1;
                const finalDiceMoins = finalDice2;
                finalDice11 = Math.max(finalDicePlus, finalDiceMoins);
                finalDice12 = Math.min(finalDicePlus, finalDiceMoins);
                updateDiceDisplay('.dice1', finalDice11);
                updateDiceDisplay('.dice2', finalDice12);
            } else {
                document.getElementById('dice-1-final').innerHTML = "?";
                document.getElementById('dice-2-final').innerHTML = "?";
            }
            await sequenceCommand("copy", SequenceTime);
            const finalcopyOutput = lastCommandOutput;
            window.lastCopyOutput = finalcopyOutput;
            // récupération du pip
            const pipCountsRaw = (finalcopyOutput.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
            let pipCountsFormatted = "";
            const match = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
            if (match) {
                const oCount = match[1];
                const xCount = match[2];
                pipCountsFormatted = `PIP. ${getUnderlinedName("GNUbg", opponentColor)} ${oCount} / ${getUnderlinedName(TextMe, playerColor)} ${xCount}`;
            }
            // position id
            const positionMatch = finalcopyOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
            if (positionMatch) {
                window.positionID = positionMatch[1].trim();
            } else {}
            // match id
            const positionMatchIDD = finalcopyOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);
            if (positionMatchIDD) {
                window.positionMatch = positionMatchIDD[1].trim();
            } else {}
            // hint 10 (avec chrono pour système lent)
            const startTime = performance.now();
            await sequenceCommand(IsItPip === 1 ? "hint 1" : "hint 10", SequenceTime);
            const endTime = performance.now();
            const elapsedTime = (endTime - startTime) / 1000;
            if (elapsedTime > 6 && !speedMode && !alertSlowShown) {
                mbtAlert(AlertSlow, 0);
                alertSlowShown = true;
            }
            const finalHintOutput = lastCommandOutput;
            window.lastHintOutput = finalHintOutput;
            const rawAvailableMoves = parseHintMoves(finalHintOutput);
            hints = rawAvailableMoves;
            if (playerlevel === 2 && rawAvailableMoves.length >= 2) {
                finalEquityLoss = Math.abs(parseFloat(rawAvailableMoves[1].eq) || 0);
                if (finalEquityLoss > 0.06) {
                    window.setTimeout(runSimulation, 100);
                    return;
                }
            }
            if (playerlevel === 3 && rawAvailableMoves.length >= 2) {
                finalEquityLoss = Math.abs(parseFloat(rawAvailableMoves[1].eq) || 0);
                if (finalEquityLoss < BEGINNER_THRESHOLD_CP) {
                    window.setTimeout(runSimulation, 100);
                    return;
                }
            }
            // --- 5. Affichage
            // hints
            displayMoveHints(rawAvailableMoves);
            // dés
            document.getElementById('dice-1-final').innerHTML = finalDice1;
            document.getElementById('dice-2-final').innerHTML = finalDice2;
            initDice(finalDice1, finalDice2);
            // éléments interface
            if (!dailyCheckInActive) document.getElementById('run_simulation').disabled = false;
            document.getElementById('single-gametype-selector').disabled = false;
            document.getElementById('gamelist').disabled = false;
            const run_anwserSpan = document.getElementById("run_anwser");
            if (run_anwserSpan) {
                run_anwserSpan.innerHTML = TextTurn;
            }
            // game list
            await gnubgCommand("list game");
            const logElement = document.getElementById("gnubg_log");
            const contentElement2 = document.getElementById('gameListContent');
            let alertContent = logElement.innerText || logElement.textContent;
            const marker = '=> list game';
            const lastIndex = alertContent.lastIndexOf(marker);
            if (lastIndex !== -1) {
                alertContent = alertContent.substring(lastIndex + marker.length).trim();
                let lines = alertContent.split('\n');
                alertContent = lines.map(line => {
                    line = line.replace(/(\d\d|\d\s?)\s+:/g, '$1:');
                    line = line.replace(/^(Doubles to)\s+/, '$1 ');
                    let cleanedLine = line.replace(/ {5,}/, '\n');
                    cleanedLine = cleanedLine.replace(/(\d\d|\d)\s+:/g, '$1:');
                    return cleanedLine.trim();
                }).join('\n');
            }
            contentElement2.style.fontFamily = '\'Afacad Flux\'';
            contentElement2.style.whiteSpace = 'pre';
            window.lastGameListAlertContent = alertContent;
            const pipLineForDisplayChecker = (IsItPip === 1 && showPipGuess) ? 'PIP. <span class="pip-redacted-block"></span>' : pipCountsFormatted;
            contentElement2.innerHTML = pipLineForDisplayChecker + "<br/>_____________<br/><br/>" + alertContent + "<br/><button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>";
            setSubmitButtonState(false);
            lastTurnMBT = 1;
            boardReadyForInput = (IsItPip === 0);
            document.getElementById('mbt-button').disabled = false;
            document.getElementById('submitko').disabled = false;
            if (IsItPip === 1) {
                if (showPipGuess) {
                    showPipGuessRow();
                } else if (gainGuessMode !== 'off') {
                    showGainGuessRow();
                }
            }
            ['virtual-keyboard', 'virtual-keyboardcube', 'dice1cube', 'cubeMatch', 'dice1top', 'dice2top', 'command_text'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.opacity = '1';
            });
        }


    })();
}

// **********
// Hint Cube
// **********
function parseCubeHint(output) {
    const equityMatch = output.match(/(?:1\.|2\.)\s+(?:No double|Double|Cubeful).*?([+-]?\d+\.\d+)/i);
    const actionMatch = output.match(/Proper cube action:\s+(.*)/i);
    let action = TextCubeActionUnknown;
    if (actionMatch) {
        action = actionMatch[1].trim();
    } else if (output.includes("Double, pass")) {
        action = "Double, pass";
    } else if (output.includes("Double, take")) {
        action = "Double, take";
    }
    return {
        equity: equityMatch ? parseFloat(equityMatch[1]) : 0,
        action: action
    };
}
let CubeEquityLost = 0;

function extractEquityFromCubeHint(raw) {
    if (!raw) return null;
    const lines = raw.replace("=> hint", "").trim().split('\n').map(l => l.trim()).filter(l => l !== "");
    const probasLine = lines.find(l => l.match(/\d\.\d{3}.* - .*\d\.\d{3}/));
    if (!probasLine) return null;
    const blocks = probasLine.split(" - ");
    if (blocks.length !== 2) return null;
    const uP = blocks[0].trim().split(/\s+/).map(parseFloat);
    const oP = blocks[1].trim().split(/\s+/).map(parseFloat);
    if (uP.length < 3 || oP.length < 3 || uP.slice(0, 3).some(isNaN) || oP.slice(0, 3).some(isNaN)) return null;
    return {
        MeWin: uP[0],
        MeGam: uP[1],
        MeBack: uP[2],
        AdWin: oP[0],
        AdGam: oP[1],
        AdBack: oP[2]
    };
}

function formatCubeHint(raw, what) {
    if (!raw) return TextNoDataAvailable;
    CubeEquityLost = 0;
    let lines = raw.replace("=> hint", "").trim().split('\n').map(l => l.trim()).filter(l => l !== "");
    const isTakePass = (what === "take/pass");
    if (isTakePass) {
        let gnuTakeLine = lines.find(l => l.includes("Double, take")) || "0.000";
        let takeMatch = gnuTakeLine.match(/[+-]\d\.\d{3}/);
        let userTakeEq = takeMatch ? parseFloat(takeMatch[0]) * -1 : 0;
        let userPassEq = -1.000;
        CubeEquityLost = (userTakeEq >= userPassEq) ? (userPassEq - userTakeEq) : (userTakeEq - userPassEq);
    } else {
        for (let i = lines.length - 1; i >= 0; i--) {
            if (lines[i].match(/^[1-3]\./)) {
                let match = lines[i].match(/\(\s*([-+]\d\.\d{3})\s*\)/);
                CubeEquityLost = match ? parseFloat(match[1]) : 0;
                break;
            }
        }
    }
    let output = "";
    const formatSign = (val) => (isNaN(val) ? "0.000" : (val >= 0 ? "+" : "") + val.toFixed(3));
    const underlineStart = '<span style="text-decoration:underline">';
    const underlineEnd = '</span>';
    let cubelessLine = lines.find(l => l.includes("cubeless equity")) || "";
    let probasLine = lines.find(l => l.match(/\d\.\d{3}.* - .*\d\.\d{3}/)) || "0.500 0.000 0.000 - 0.500 0.000 0.000";
    let blocks = probasLine.split(" - ");
    let userProbsRaw = (isTakePass && blocks.length === 2 && showprobascube !== 2) ? blocks[1].trim() : blocks[0].trim();
    let uP = userProbsRaw.split(/\s+/);
    if (showprobascube === 2) {
        let cubelessMatch = cubelessLine.split('equity')[1];
        let cubelessContent = cubelessMatch ? cubelessMatch.trim().replace("Money", CubeHintMoney) : "0.000";
        output += `${underlineStart}${CubeHintTitle1}${underlineEnd}\n${CubeHintSubTitle1} ${cubelessContent}\n`;
        output += `${probasLine}\n`;
        output += `${underlineStart}${CubeHintTitle2}${underlineEnd}\n`;
        lines.forEach(l => {
            if (l.match(/^[1-3]\./)) {
                let formatted = l.replace(/\s+/g, ' ')
                    .replace("No double", CubeHintNoDouble)
                    .replace("Double, pass", `${CubeHintDouble}, ${CubeHintPass}`)
                    .replace("Double, take", `${CubeHintDouble}, ${CubeHintTake}`)
                    .replace("Take", CubeHintTake)
                    .replace("Pass", CubeHintPass);
                output += formatted + "\n";
            }
        });
    } else {
        if (showprobascube === 1 && uP.length >= 3) {
            output += `${underlineStart}${CubeHintTitle1}${underlineEnd}\n`;
            output += `Win: ${percentBef}${(uP[0]*100).toFixed(1)}${percentAft} · G: ${percentBef}${(uP[1]*100).toFixed(1)}${percentAft} · BG: ${percentBef}${(uP[2]*100).toFixed(1)}${percentAft}\n`;
        }
        output += `${underlineStart}${CubeHintTitle2}${underlineEnd}\n`;
        if (isTakePass) {
            let gnuTakeLine = lines.find(l => l.includes("Double, take")) || "0.000";
            let takeMatch = gnuTakeLine.match(/[+-]\d\.\d{3}/);
            let userTakeEq = takeMatch ? parseFloat(takeMatch[0]) * -1 : 0;
            let userPassEq = -1.000;
            if (userTakeEq >= userPassEq) {
                output += `1. ${CubeHintTake}: ${formatSign(userTakeEq)}\n`;
                output += `2. ${CubeHintPass}: ${formatSign(userPassEq)} (${formatSign(CubeEquityLost)})\n`;
            } else {
                output += `1. ${CubeHintPass}: ${formatSign(userPassEq)}\n`;
                output += `2. ${CubeHintTake}: ${formatSign(userTakeEq)} (${formatSign(CubeEquityLost)})\n`;
            }
        } else {
            lines.forEach(l => {
                if (l.match(/^[1-3]\./)) {
                    let matchEq = l.match(/[+-]\d\.\d{3}/);
                    let equity = matchEq ? parseFloat(matchEq[0]) : 0;
                    let actionLabel = l.includes("No double") ? CubeHintNoDouble :
                        (l.includes("Double, pass") ? `${CubeHintDouble}, ${CubeHintPass}` :
                            (l.includes("Double, take") ? `${CubeHintDouble}, ${CubeHintTake}` : CubeHintDouble));
                    let matchError = l.match(/\(\s*([-+]\d\.\d{3})\s*\)/);
                    let errorStr = matchError ? ` (${matchError[1]})` : "";
                    output += `${l.split('.')[0]}. ${actionLabel}: ${formatSign(equity)}${errorStr}\n`;
                }
            });
        }
    }
    let proper = lines.find(l => l.includes("Proper cube action"));
    if (proper) {
        let actionPart = "";
        if (showprobascube === 2) {
            actionPart = proper.split(":")[1]?.trim() || "";
        } else if (isTakePass) {
            actionPart = proper.toLowerCase().includes("take") ? CubeHintTake : CubeHintPass;
        } else {
            actionPart = proper.split(":")[1]?.split(",")[0]?.trim() || "";
            actionPart = actionPart.replace(/redouble/gi, "double").replace(/never double/i, "No double");
        }
        let translatedAction = actionPart.replace("No double", CubeHintNoDouble)
            .replace("Too good to double", CubeHintTooGood)
            .replace("Double", CubeHintDouble)
            .replace("Take", CubeHintTake)
            .replace("Pass", CubeHintPass);
        const probaMatch = proper.match(/\(.*\)/);
        let probaStr = probaMatch ? probaMatch[0] : "";
        probaStr = "";
        output += (showprobascube === 2) ? `${CubeHintProper}: ${translatedAction}` : `${CubeHintProper}: ${translatedAction} ${probaStr}`;
    }
    return output;
}
async function setupCubeContext(matchLen, scoreGnu, scoreMe, positionId, whatDecision, cubeValue) {
    await sequenceCommand("take", SequenceTime);
    await sequenceCommand(`set matchlength ${matchLen}`, SequenceTime);
    await sequenceCommand(`set score ${scoreGnu} ${scoreMe}`, SequenceTime);
    await sequenceCommand("set cube use on", SequenceTime);
    await sequenceCommand("set beavers 0", SequenceTime);
    await sequenceCommand("set crawford off", SequenceTime);
    await sequenceCommand(matchLen === 0 ? "set jacoby on" : "set jacoby off", SequenceTime);
    await sequenceCommand(whatDecision === "take/pass" ? "set turn gnubg" : "set turn somebody", SequenceTime);
    await sequenceCommand(`set board ${positionId}`, SequenceTime);
    await sequenceCommand("set cube center", SequenceTime);
    await sequenceCommand(`set cube value ${cubeValue}`, SequenceTime);
    if (whatDecision === "take/pass") {
        if (cubeValue > 1) {
            await sequenceCommand("set cube owner gnubg", SequenceTime);
        }
        await sequenceCommand("set turn gnubg", SequenceTime);
        await sequenceCommand("double", SequenceTime);
    } else {
        if (cubeValue > 1) {
            await sequenceCommand("set cube owner somebody", SequenceTime);
        }
        await sequenceCommand("set turn somebody", SequenceTime);
    }
}

// *****************
// Simulation Cube
// *****************
let cubeDatasHint = "";
let what;
let currentPlayerScore = 0;
let opponentPlayerScore = 0;
let limitLength = 0;
let steps = 0;
let jacobyWarmedUp = false;

async function warmUpJacobyIfNeeded() {
    if (jacobyWarmedUp) return;
    suppressBoardRedraw = true;
    try {
        await sequenceCommand("set jacoby on", SequenceTime);
        await sequenceCommand("set board 4HPwATDgc/ABMA", SequenceTime);
        await sequenceCommand("set cube center", SequenceTime);
        await sequenceCommand("set cube value 1", SequenceTime);
        await sequenceCommand("set turn somebody", SequenceTime);
        await sequenceCommand("hint", SequenceTime);
    } finally {
        suppressBoardRedraw = false;
    }
    jacobyWarmedUp = true;
}

function runSimulationcube() {
    navContext = null;
    updateNavArrows();
    SequenceTimeMove = (speedMode || playerlevel === 2 || playerlevel === 3) ? 0 : 30;
    if (IsItMix === 1 || dailyCheckInActive) {
        ['virtual-keyboard', 'virtual-keyboardcube', 'dice1cube', 'cubeMatch', 'dice1top', 'dice2top', 'command_text'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '0';
        });
    }
    trackActiveSession();
    applyOrientationForNewPuzzle();
    window.moneyCubeHints = null;
    window.cubeHintShowMoney = false;
    moveDraft.from = null;
    moveDraft.moves = [];
    updateCommandText();
    customplay = 0;
    currentReplayData = null;
    document.getElementById('mbt-button').disabled = true;
    document.getElementById('submitko').disabled = true;
    document.getElementById('btncube1').disabled = true;
    document.getElementById('btncube2').disabled = true;
    document.getElementById('btncube1').classList.remove('selected');
    document.getElementById('btncube2').classList.remove('selected');
    document.getElementById('run_simulationcube').disabled = true;
    document.getElementById('single-match-selector').disabled = true;
    document.getElementById('gamelistcube').disabled = true;
    document.getElementById('hintslistcube').disabled = true;
    document.getElementById('gnubg_log').innerHTML = "";
    const cube_anwserSpan = document.getElementById("cube_anwser");
    cube_anwserSpan.innerHTML = TextWait;
    document.querySelector('#dice1cube i').textContent = '64';
    let matchSettings = getMatchLengthSettings();
    // --- 1. Mode mix
    if (matchSettings.typeM === 1) {
        const nonAllKeysC = [2, 3, 4];
        const randomIndexC = Math.floor(Math.random() * nonAllKeysC.length);
        const randomKeyC = nonAllKeysC[randomIndexC];
        switch (randomKeyC) {
            case 2:
                matchSettings = {
                    typeM: 0
                };
                break;
            case 3:
                matchSettings = {
                    typeM: 5
                };
                break;
            case 4:
                matchSettings = {
                    typeM: 11
                };
                break;
        }
    }
    // --- 2. Score aléatoire
    limitLength = matchSettings.typeM;
    window.limitLength = limitLength;
    currentPlayerScore = 0;
    opponentPlayerScore = 0;
    window.somebodyScore = 0;
    window.gnubgScore = 0;
    if (limitLength > 0) {
        currentPlayerScore = Math.floor(Math.random() * limitLength);
        opponentPlayerScore = Math.floor(Math.random() * limitLength);
        while (currentPlayerScore === limitLength - 1 && opponentPlayerScore === limitLength - 1) {
            opponentPlayerScore = Math.floor(Math.random() * limitLength);
        }
        window.somebodyScore = currentPlayerScore;
        window.gnubgScore = opponentPlayerScore;
    }
    // --- 3. Nombre de coups aléatoire
    let MATCH_LENGTH_CUBE = Math.floor(Math.random() * (20 - 8 + 1)) + 8;
    window.currentMatchLength = matchSettings.typeM;
    document.getElementById("cubeMatch").innerHTML = getUnderlinedName("GNUbg", opponentColor) + " " + opponentPlayerScore + " - " + currentPlayerScore + " " + getUnderlinedName(TextMe, playerColor) + " [" + window.currentMatchLength + "]";
    // --- 4. Variables joueurs
    let currentPlayerName = 'gnubg';
    let opponentPlayerName = 'somebody';
    // --- 5. Simulation
    (async function() {
        let pipCountsFormatted = "";
        // --- 5.1. Init GNU
        if (matchSettings.typeM === 0) {
            await warmUpJacobyIfNeeded();
        }
        await sequenceCommand(`set matchlength ${matchSettings.typeM}`, SequenceTime);
        await sequenceCommand("new match", SequenceTime);
        await sequenceCommand(`set score ${opponentPlayerScore} ${currentPlayerScore}`, SequenceTime);
        await sequenceCommand("set cube use on", SequenceTime);
        await sequenceCommand("set beavers 0", SequenceTime);
        await sequenceCommand("set crawford off", SequenceTime);
        if (matchSettings.typeM === 0) {
            await sequenceCommand("set jacoby on", SequenceTime);
        } else {
            await sequenceCommand("set jacoby off", SequenceTime);
        }
        await sequenceCommand("set evaluation chequerplay evaluation plies 1", SequenceTime);
        // --- 5.2. Tirages des dés
        await sequenceCommand("dicerolls 50", SequenceTime);
        diceSequence = parseDicemoves(lastCommandOutput);
        diceIndex = 0;
        if (diceSequence.length < 29) {
            if (!dailyCheckInActive) document.getElementById('run_simulationcube').disabled = false;
            return;
        }
        // --- 5.3. Nouveau jeu et détection du premier joueur
        await sequenceCommand("new game", SequenceTime);
        await sequenceCommand("copy", SequenceTime);
        let output = lastCommandOutput;
        if (output.includes("X: somebody")) {
            currentPlayerName = 'somebody';
            opponentPlayerName = 'gnubg';
        } else {
            currentPlayerName = 'gnubg';
            opponentPlayerName = 'somebody';
        }
        // --- 5.4. Boucle de jeu
        if (playerlevel === 2) {
            MATCH_LENGTH_CUBE = 20;
        }
        for (let step = 1; step <= MATCH_LENGTH_CUBE; step++) {
            if (step > 8) {
                await sequenceCommand("eval", SequenceTime);
                const eqMatch = lastCommandOutput.match(/([+-]?\d+\.\d+)/);
                const equity = eqMatch ? parseFloat(eqMatch[1]) : 0;
                const absEquity = Math.abs(equity);
                const cubeWindowMin = (levelThresholdCube < Infinity) ? Math.max(0.25, levelThresholdCube) : 0.25;
                const cubeWindowMax = (levelThresholdCube < Infinity) ? Math.min(0.75, 1 - levelThresholdCube) : 0.75;
                const cubeStepRange = Math.max(1, MATCH_LENGTH_CUBE - 9);
                const cubeProgress = Math.min(1, (step - 9) / cubeStepRange);
                const cubeStopChance = (levelStopProb > 0) ?
                    1 / 2 + (1 / 2) * cubeProgress :
                    1 / 3 + (2 / 3) * cubeProgress;


                if (playerlevel === 2) {
                    document.getElementById('gnubg_log').innerHTML = "";
                    await sequenceCommand("show turn", SequenceTime);
                    const isSomebodyTurnExp = lastCommandOutput.includes("somebody");
                    await sequenceCommand("hint", SequenceTime);
                    let celMatch;
                    if (isSomebodyTurnExp) {
                        celMatch = lastCommandOutput.match(/\(\s*([-+]\d+\.\d+)\s*\)\s*\n?\s*Proper cube action/);
                    } else {
                        celMatch = lastCommandOutput.match(/\d\.\s+(?:No double|Double, take|Double, pass)\s+[+-]\d+\.\d+\s+\(\s*([-+]\d+\.\d+)\s*\)/);
                    }
                    CubeEquityLost = celMatch ? parseFloat(celMatch[1]) : 0;
                    if (Math.abs(CubeEquityLost) < 0.08) {
                        break;
                    }
                } else if (playerlevel === 3) {
                    document.getElementById('gnubg_log').innerHTML = "";
                    await sequenceCommand("show turn", SequenceTime);
                    const isSomebodyTurnBeg = lastCommandOutput.includes("somebody");
                    await sequenceCommand("hint", SequenceTime);
                    let celMatchBeg;
                    if (isSomebodyTurnBeg) {
                        celMatchBeg = lastCommandOutput.match(/\(\s*([-+]\d+\.\d+)\s*\)\s*\n?\s*Proper cube action/);
                    } else {
                        celMatchBeg = lastCommandOutput.match(/\d\.\s+(?:No double|Double, take|Double, pass)\s+[+-]\d+\.\d+\s+\(\s*([-+]\d+\.\d+)\s*\)/);
                    }
                    CubeEquityLost = celMatchBeg ? parseFloat(celMatchBeg[1]) : 0;
                    if (Math.abs(CubeEquityLost) >= BEGINNER_THRESHOLD_CUBE) {
                        break;
                    }
                } else if (absEquity >= cubeWindowMin && absEquity <= cubeWindowMax && Math.random() < cubeStopChance) {


                    await sequenceCommand("hint", SequenceTime);
                    const checkData = parseCubeHint(lastCommandOutput);
                    if (checkData.action !== "Unknown") {
                        const takeMatch = checkData.action.match(/\((\d+\.?\d*)%\)/);
                        const takePercent = takeMatch ? parseFloat(takeMatch[1]) : 100;
                        if (checkData.action.includes("No double") && takePercent < 15) {
                            continue;
                        }
                        currentPuzzleAction = checkData.action;
                        await sequenceCommand("show turn", SequenceTime);
                        const isGnuTurn = lastCommandOutput.includes("gnubg");
                        if (isGnuTurn) {
                            if (equity > 0 && Math.random() < 0.50) {
                                break;
                            } else {
                                continue;
                            }
                        } else {
                            break;
                        }
                    }
                }
            }
            if (step === 1) {
                await sequenceCommand("hint 1", SequenceTime);
                const hintOutput = lastCommandOutput;
                const bestMove = parseBestMove(hintOutput);
                if (bestMove) {
                    await sequenceCommand(`move ${bestMove}`, SequenceTimeMove);
                } else {
                    await sequenceCommand("move", SequenceTimeMove);
                }
                await sequenceCommand("", SequenceTime);
                output = lastCommandOutput;
                continue;
            }
            if (diceIndex >= diceSequence.length) break;
            const currentDice = diceSequence[diceIndex];
            diceIndex++;
            finalDice1 = parseInt(currentDice.charAt(0));
            finalDice2 = parseInt(currentDice.charAt(1));
            if (finalDice1 === 0 || isNaN(finalDice1) || finalDice1 < 1 || finalDice1 > 6) finalDice1 = 1;
            if (finalDice2 === 0 || isNaN(finalDice2) || finalDice2 < 1 || finalDice2 > 6) finalDice2 = 1;
            await sequenceCommand(`set dice ${finalDice1} ${finalDice2}`, SequenceTime);
            await sequenceCommand("hint 1", SequenceTime);
            const hintOutput = lastCommandOutput;
            const bestMove = parseBestMove(hintOutput);
            if (bestMove) {
                await sequenceCommand(`move ${bestMove}`, SequenceTimeMove);
            } else {
                await sequenceCommand("move", SequenceTimeMove);
            }
            await sequenceCommand("", SequenceTime);
            output = lastCommandOutput;
        }
        // --- 5.5. on s'assure d'avoir un hint cube valide
        await sequenceCommand("", SequenceTime);
        await sequenceCommand("hint", SequenceTime);
        let cubeData = parseCubeHint(lastCommandOutput);
        // Correction si Unknown : jouer un coup de plus
        if (cubeData.action === "Unknown") {
            if (diceIndex < diceSequence.length) {
                const correctionDice = diceSequence[diceIndex];
                const d1 = parseInt(correctionDice.charAt(0));
                const d2 = parseInt(correctionDice.charAt(1));
                await sequenceCommand(`set dice ${d1} ${d2}`, SequenceTime);
                await sequenceCommand("hint 1", SequenceTime);
                const bestMoveCorrection = parseBestMove(lastCommandOutput);
                if (bestMoveCorrection) {
                    await sequenceCommand(`move ${bestMoveCorrection}`, SequenceTimeMove);
                } else {
                    await sequenceCommand("move", SequenceTimeMove);
                }
                diceIndex++;
            }
            await sequenceCommand("hint", SequenceTime);
            cubeData = parseCubeHint(lastCommandOutput);
        }
        // --- 5.6. Déterminer what et qui joue
        await sequenceCommand("show turn", SequenceTime);
        const turnOutput = lastCommandOutput;
        const isSomebodyTurn = turnOutput.includes("somebody");
        if (isSomebodyTurn) {
            if (limitLength > 0 && currentPlayerScore === limitLength - 1) {
                document.getElementById('gnubg_log').innerHTML = "";
                if (IsItMix === 1) {
                    window.setTimeout(lastMixWasCube ? runSimulationcube : runSimulation, 2);
                } else {
                    window.setTimeout(runSimulationcube, 100);
                }
                return;
            }
            what = "double/no double";
            await sequenceCommand("set turn somebody", SequenceTime);
            await sequenceCommand("copy", SequenceTime);
            const finalcopyOutput = lastCommandOutput;
            const positionId = finalcopyOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
            if (positionId) window.positionID = positionId[1].trim();
            const positionMatch = finalcopyOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);
            if (positionMatch) window.positionMatch = positionMatch[1].trim();
            const pipCountsRaw = (finalcopyOutput.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
            const matchPip = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
            pipCountsFormatted = matchPip ? `PIP. ${getUnderlinedName("GNUbg", opponentColor)} ${matchPip[1]} / ${getUnderlinedName(TextMe, playerColor)} ${matchPip[2]}` : "";
            const scoreMatch = finalcopyOutput.match(/is:\s*gnubg\s+(\d+),\s*somebody\s+(\d+)/);
            window.gnubgScore = scoreMatch ? parseInt(scoreMatch[1]) : opponentPlayerScore;
            window.somebodyScore = scoreMatch ? parseInt(scoreMatch[2]) : currentPlayerScore;
            window.limitLength = limitLength;
        } else {
            await sequenceCommand("eval", SequenceTime);
            const eqMatch2 = lastCommandOutput.match(/([+-]?\d+\.\d+)/);
            const FinalEquity = eqMatch2 ? parseFloat(eqMatch2[1]) : 0;
            const gnuIsAtOneAway = (limitLength > 0 && opponentPlayerScore === limitLength - 1);
            if (FinalEquity >= 0.48 && FinalEquity <= 0.78 && Math.random() < 0.7 && !gnuIsAtOneAway) {
                what = "take/pass";
                await sequenceCommand("double", SequenceTime);
                await sequenceCommand("copy", SequenceTime);
                const finalcopyOutput = lastCommandOutput;
                const positionId = finalcopyOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
                if (positionId) window.positionID = positionId[1].trim();
                const positionMatch = finalcopyOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);
                if (positionMatch) window.positionMatch = positionMatch[1].trim();
                const pipCountsRaw = (finalcopyOutput.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
                const matchPip = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
                pipCountsFormatted = matchPip ? `PIP. ${getUnderlinedName("GNUbg", opponentColor)} ${matchPip[1]} / ${getUnderlinedName(TextMe, playerColor)} ${matchPip[2]}` : "";
                const scoreMatch = finalcopyOutput.match(/is:\s*gnubg\s+(\d+),\s*somebody\s+(\d+)/);
                window.gnubgScore = scoreMatch ? parseInt(scoreMatch[1]) : opponentPlayerScore;
                window.somebodyScore = scoreMatch ? parseInt(scoreMatch[2]) : currentPlayerScore;
            } else {
                what = "double/no double";
                if ((FinalEquity < 0.35 || FinalEquity > 0.85) && Math.random() < 0.75) {
                    document.getElementById('gnubg_log').innerHTML = "";
                    if (IsItMix === 1) {
                        window.setTimeout(lastMixWasCube ? runSimulationcube : runSimulation, 2);
                    } else {
                        window.setTimeout(runSimulationcube, 100);
                    }
                    return;
                }
                if (diceIndex < diceSequence.length) {
                    const correctionDice = diceSequence[diceIndex];
                    const d1 = parseInt(correctionDice.charAt(0));
                    const d2 = parseInt(correctionDice.charAt(1));
                    await sequenceCommand(`set dice ${d1} ${d2}`, SequenceTime);
                    await sequenceCommand("hint 1", SequenceTime);
                    const bestMoveCorrection = parseBestMove(lastCommandOutput);
                    if (bestMoveCorrection) {
                        await sequenceCommand(`move ${bestMoveCorrection}`, SequenceTimeMove);
                    } else {
                        await sequenceCommand("move", SequenceTimeMove);
                    }
                    diceIndex++;
                }
                if (limitLength > 0 && currentPlayerScore === limitLength - 1) {
                    document.getElementById('gnubg_log').innerHTML = "";
                    if (IsItMix === 1) {
                        window.setTimeout(lastMixWasCube ? runSimulationcube : runSimulation, 2);
                    } else {
                        window.setTimeout(runSimulationcube, 100);
                    }
                    return;
                }
                await sequenceCommand("show turn", SequenceTime);
                if (!lastCommandOutput.includes("somebody")) {
                    document.getElementById('gnubg_log').innerHTML = "";
                    if (IsItMix === 1) {
                        window.setTimeout(lastMixWasCube ? runSimulationcube : runSimulation, 2);
                    } else {
                        window.setTimeout(runSimulationcube, 100);
                    }
                    return;
                }
                await sequenceCommand("copy", SequenceTime);
                const finalcopyOutput = lastCommandOutput;
                const positionId = finalcopyOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
                if (positionId) window.positionID = positionId[1].trim();
                const positionMatch = finalcopyOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);
                if (positionMatch) window.positionMatch = positionMatch[1].trim();
                const pipCountsRaw = (finalcopyOutput.match(/Pip counts\s*:\s*(.*)/) || [])[1]?.trim() || "";
                const matchPip = pipCountsRaw.match(/O\s*(\d+),\s*X\s*(\d+)/);
                pipCountsFormatted = matchPip ? `PIP. ${getUnderlinedName("GNUbg", opponentColor)} ${matchPip[1]} / ${getUnderlinedName(TextMe, playerColor)} ${matchPip[2]}` : "";
                const scoreMatch = finalcopyOutput.match(/is:\s*gnubg\s+(\d+),\s*somebody\s+(\d+)/);
                window.gnubgScore = scoreMatch ? parseInt(scoreMatch[1]) : opponentPlayerScore;
                window.somebodyScore = scoreMatch ? parseInt(scoreMatch[2]) : currentPlayerScore;
            }
        }
        // --- 5.7. Hint final
        await sequenceCommand("copy", SequenceTime);
        window.lastCubeCopyOutput = lastCommandOutput;
        await sequenceCommand("hint", SequenceTime);
        const cubeDatas = lastCommandOutput;
        window.lastCubeHintOutput = cubeDatas;
        cubeData = parseCubeHint(cubeDatas);
        cubeDatasHint = formatCubeHint(cubeDatas, what);
        const cubeEquityItem = extractEquityFromCubeHint(cubeDatas);
        rawHintsForEquity = cubeEquityItem ? [cubeEquityItem] : [];





        if (playerlevel === 2 && Math.abs(CubeEquityLost) > 0.08) {
            document.getElementById('gnubg_log').innerHTML = "";
            if (dailyCheckInActive) {
                runSimulationcube();
                return;
            }

            if (IsItMix === 1) {
                window.setTimeout(lastMixWasCube ? runSimulationcube : runSimulation, 2);
            } else {
                window.setTimeout(runSimulationcube, 100);
            }
            return;
        }
        if (playerlevel === 3 && Math.abs(CubeEquityLost) < BEGINNER_THRESHOLD_CUBE) {
            document.getElementById('gnubg_log').innerHTML = "";
            if (dailyCheckInActive) {
                runSimulationcube();
                return;
            }

            if (IsItMix === 1) {
                window.setTimeout(lastMixWasCube ? runSimulationcube : runSimulation, 2);
            } else {
                window.setTimeout(runSimulationcube, 100);
            }
            return;
        }
        // --- 5.8. Boutons



        const lines = cubeDatas.trim().split('\n');
        const properActionLine = lines[lines.length - 1].toLowerCase().replace(/redouble/g, "double").replace(/never double/g, "no double");
        const btn1 = document.getElementById('btncube1');
        const btn2 = document.getElementById('btncube2');
        let correctKey = "";
        let isOptional = properActionLine.includes("optional");
        if (what === "double/no double") {
            btn1.textContent = CubeHintDouble;
            btn1.dataset.key = "double";
            btn2.textContent = CubeHintNoDouble;
            btn2.dataset.key = "nodouble";
            if (properActionLine.includes("no double") || properActionLine.includes("too good")) {
                correctKey = "nodouble";
            } else if (properActionLine.includes("double")) {
                correctKey = "double";
            }
        } else if (what === "take/pass") {
            btn1.textContent = CubeHintTake;
            btn1.dataset.key = "take";
            btn2.textContent = CubeHintPass;
            btn2.dataset.key = "pass";
            document.querySelector('#dice1cube i').textContent = '2';
            if (properActionLine.includes("pass")) {
                correctKey = "pass";
            } else if (properActionLine.includes("take")) {
                correctKey = "take";
            }
        }
        if (isOptional && what === "double/no double") {
            btn1.dataset.cubeEquity = "0";
            btn2.dataset.cubeEquity = "0";
        } else {
            btn1.dataset.cubeEquity = (btn1.dataset.key === correctKey) ? "0" : "1";
            btn2.dataset.cubeEquity = (btn2.dataset.key === correctKey) ? "0" : "1";
        }
        // --- 5.9. Pip + game list
        const contentElement2 = document.getElementById('gameListContent');
        await gnubgCommand("list game");
        const logElement = document.getElementById("gnubg_log");
        let alertContent = logElement.innerText || logElement.textContent;
        const marker = '=> list game';
        const lastIndex = alertContent.lastIndexOf(marker);
        if (lastIndex !== -1) {
            alertContent = alertContent.substring(lastIndex + marker.length).trim();
            let lines = alertContent.split('\n');
            alertContent = lines.map(line => {
                line = line.replace(/(\d\d|\d\s?)\s+:/g, '$1:');
                line = line.replace(/^(Doubles to)\s+/, '$1 ');
                let cleanedLine = line.replace(/ {5,}/, '\n');
                cleanedLine = cleanedLine.replace(/(\d\d|\d)\s+:/g, '$1:');
                return cleanedLine.trim();
            }).join('\n');
        }
        contentElement2.style.fontFamily = '\'Afacad Flux\'';
        contentElement2.style.whiteSpace = 'pre';
        window.lastGameListAlertContent = alertContent;
        if (limitLength !== 0) {
            const originalMatchLen = limitLength;
            const originalScoreGnu = window.gnubgScore;
            const originalScoreMe = window.somebodyScore;
            const originalPositionId = window.positionID;
            const cubeBaselineValue = (typeof lastCubeValueMBT === 'number' && lastCubeValueMBT > 0) ? lastCubeValueMBT : 1;
            suppressBoardRedraw = true;
            const savedCubeEquityLost = CubeEquityLost;
            await setupCubeContext(0, 0, 0, originalPositionId, what, cubeBaselineValue);
            await sequenceCommand("hint", SequenceTime);
            const moneyCubeDatas = lastCommandOutput;
            const savedShowProbaCube = showprobascube;
            showprobascube = 0;
            const moneyMinimal = formatCubeHint(moneyCubeDatas, what);
            showprobascube = 1;
            const moneyEssential = formatCubeHint(moneyCubeDatas, what);
            showprobascube = 2;
            const moneyRaw = formatCubeHint(moneyCubeDatas, what);
            showprobascube = savedShowProbaCube;
            window.moneyCubeHints = {
                minimal: moneyMinimal,
                essential: moneyEssential,
                raw: moneyRaw
            };
            CubeEquityLost = savedCubeEquityLost;
            await setupCubeContext(originalMatchLen, originalScoreGnu, originalScoreMe, originalPositionId, what, cubeBaselineValue);
            suppressBoardRedraw = false;
        }
        const pipLineForDisplay = (showPipGuess && IsItMix === 1 && pipGainInMix && !dailyCheckInActive) ? 'PIP. <span class="pip-redacted-block"></span>' : pipCountsFormatted;
        contentElement2.innerHTML = pipLineForDisplay + "<br/>_____________<br/><br/>" + alertContent + "<br/><button class=\"copygame\" onclick=\"copyGameListContent(this)\">" + CopyId + "</button>";
        // --- 5.10. Affichage final
        if (!dailyCheckInActive) document.getElementById('run_simulationcube').disabled = false;
        document.getElementById('single-match-selector').disabled = false;
        document.getElementById('gamelistcube').disabled = false;
        if (IsItMix === 1) {
            document.getElementById('gamelist').disabled = false;
        }
        cube_anwserSpan.innerHTML = TextTurnCube;
        document.getElementById('mbt-button').disabled = false;
        if (IsItMix === 1 && pipGainInMix && !dailyCheckInActive && (showPipGuess || gainGuessMode !== 'off')) {
            if (showPipGuess) {
                showPipGuessRow();
            } else {
                showGainGuessRow();
            }
        } else {
            document.getElementById('btncube1').disabled = false;
            document.getElementById('btncube2').disabled = false;
        }
        document.getElementById('submitko').disabled = false;
        ['virtual-keyboard', 'virtual-keyboardcube', 'dice1cube', 'cubeMatch', 'dice1top', 'dice2top', 'command_text'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '1';
        });
    })();
}

// **********************
// Simulation CP & Cube
// **********************
function waitForText(id, expectedText) {
    return new Promise(resolve => {
        const element = document.getElementById(id);
        if (!element) {
            resolve();
            return;
        }
        if (element.innerHTML === expectedText) {
            resolve();
            return;
        }
        const observer = new MutationObserver(() => {
            if (element.innerHTML === expectedText) {
                observer.disconnect();
                resolve();
            }
        });
        observer.observe(element, {
            childList: true,
            subtree: true,
            characterData: true
        });
    });
}
async function CheckerCubeMix() {
    const commandEl = document.getElementById('command_text');
    const submitEl = document.getElementById('key-button-submit');
    if (commandEl && commandEl.value !== "" &&
        commandEl && commandEl.value !== "nodouble" &&
        commandEl && commandEl.value !== "double" &&
        commandEl && commandEl.value !== "take" &&
        commandEl && commandEl.value !== "pass" &&
        submitEl && submitEl.value === TextSubmit &&
        IsItCube === 0 && IsItPip === 0) {
        const confirmSubmit = await mbtAlert(AlertSubmit, 1);
        if (!confirmSubmit) return;
    }
    if (IsItPip === 1 || (IsItMix === 1 && IsItCube === 1 && !dailyCheckInActive)) {
        const pipVisible = document.getElementById('pip-submit').style.display !== 'none' && !document.getElementById('pip-submit').disabled;
        const gainVisible = document.getElementById('gain-submit').style.display !== 'none' && !document.getElementById('gain-submit').disabled;
        let hasValue = false;
        if (pipVisible) {
            hasValue = document.getElementById('pip-input-relative').value !== '' ||
                document.getElementById('pip-input-gnubg').value !== '' ||
                document.getElementById('pip-input-me').value !== '';
        } else if (gainVisible) {
            hasValue = document.getElementById('gain-input-win').value !== '' ||
                document.getElementById('gain-input-gammon').value !== '' ||
                document.getElementById('gain-input-backgammon').value !== '';
        }
        if (hasValue) {
            const confirmSubmit = await mbtAlert(AlertSubmit, 1);
            if (!confirmSubmit) return;
        }
    }
    if (dailyCheckInActive) {
        dailyCheckInNext();
        return;
    }
    let targetId = "";
    let expectedText = "";
    if (gainGuessPending) {
        gainGuessPending = false;
        showGainGuessRow();
        return;
    }
    if (cubeDecisionPending) {
        cubeDecisionPending = false;
        revealCubeDecisionNow();
        return;
    }
    if (IsItPip === 1) {
        runSimulation();
        return;
    }
    if (IsItCube === 0 && IsItMix === 0) {
        runSimulation();
        return;
    }
    if (IsItCube === 1 && IsItMix === 0) {
        runSimulationcube();
        return;
    }
    if (IsItMix === 1) {
        const elements = [
            'virtual-keyboard',
            'virtual-keyboardcube',
            'dice1cube',
            'cubeMatch',
            'dice1top',
            'dice2top',
            'command_text'
        ];
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '0';
        });
        const nombre = Math.random();
        if (nombre < 0.2) {
            lastMixWasCube = true;
            IsItCube = 1;
            mbtCube();
            await sequenceCommand("set cube use on", SequenceTimeMove);
            await sequenceCommand("set crawford off", SequenceTimeMove);
            await sequenceCommand("set beavers 0", SequenceTimeMove);
            targetId = 'cube_anwser';
            expectedText = TextTurnCube;
            runSimulationcube();
        } else {
            lastMixWasCube = false;
            IsItCube = 0;
            mbtCheckerPlay();
            await sequenceCommand("set cube use off", SequenceTimeMove);
            await sequenceCommand("set jacoby off", SequenceTimeMove);
            await sequenceCommand("set matchlength 0", SequenceTimeMove);
            await sequenceCommand("new match", SequenceTimeMove);
            targetId = 'run_anwser';
            expectedText = TextTurn;
            runSimulation();
        }
        await waitForText(targetId, expectedText);
        document.getElementById('hintsListModal').style.display = 'none';
        document.getElementById('gameListModal').style.display = 'none';
        updateOverallRating();
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.opacity = '1';
        });
    }
}


// ##################
// ### CUSTOM POSITION ###
// ##################
function createRow(id, side) {
    const num = '<div class="ko-number">' + ((id === 0 || id === 25) ? '<b>BAR</b>' : id) + '</div>';
    const controls = '<button onclick="adjust(' + id + ', -1)">−</button>' +
        '<div class="ko-value" id="display-' + id + '">0</div>' +
        '<button onclick="adjust(' + id + ', 1)">+</button>';
    const rowContent = (side === 'left') ? (num + controls) : (controls + num);
    return '<div class="ko-row">' +
        rowContent +
        '<input type="hidden" id="pos' + id + '" value="0">' +
        '</div>';
}
const topIds = [24, 23, 22, 21, 20, 19, 0, 18, 17, 16, 15, 14, 13];
document.getElementById("points-top").innerHTML = topIds.map(id => createRow(id, 'left')).join("");
const bottomIds = [1, 2, 3, 4, 5, 6, 25, 7, 8, 9, 10, 11, 12];
document.getElementById("points-bottom").innerHTML = bottomIds.map(id => createRow(id, 'right')).join("");

function adjust(id, delta) {
    const input = document.getElementById("pos" + id);
    let value = parseInt(input.value || "0");
    value += delta;
    if (value > 15) value = 15;
    if (value < -15) value = -15;
    input.value = value;
    const display = document.getElementById("display-" + id);
    display.textContent = value;
    display.classList.remove("white", "black");
    if (value > 0) display.classList.add("white");
    if (value < 0) display.classList.add("black");
}

function adjustDice(d, delta) {
    const input = document.getElementById("kodice" + d);
    let value = parseInt(input.value);
    value += delta;
    if (value > 6) value = 6;
    if (value < 1) value = 1;
    input.value = value;
}

function resetboard() {
    for (let i = 0; i <= 25; i++) {
        const input = document.getElementById("pos" + i);
        const display = document.getElementById("display-" + i);
        if (input) input.value = 0;
        if (display) {
            display.textContent = 0;
            display.classList.remove("white", "black");
        }
    }
    document.getElementById("kodice1").value = 1;
    document.getElementById("kodice2").value = 1;
    document.getElementById("koscore1").value = 0;
    document.getElementById("koscore2").value = 0;
    document.getElementById("koscore3").value = 0;
    document.getElementById("kocube1").value = 64;
}

function invertBoard() {
    const values = [];
    for (let i = 0; i <= 25; i++) {
        const input = document.getElementById("pos" + i);
        values[i] = input ? (parseInt(input.value, 10) || 0) : 0;
    }
    for (let i = 0; i <= 25; i++) {
        const newValue = -values[25 - i];
        const input = document.getElementById("pos" + i);
        const display = document.getElementById("display-" + i);
        if (input) input.value = newValue;
        if (display) {
            display.textContent = newValue;
            display.classList.remove("white", "black");
            if (newValue > 0) display.classList.add("white");
            if (newValue < 0) display.classList.add("black");
        }
    }
}

document.querySelectorAll('#koinput > div').forEach(row => {
    const leftSpan = row.querySelector('span:first-child');
    const rightSpan = row.querySelector('span:last-child');
    const input = row.querySelector('input');
    const mark = row.querySelector('mark');
    if (!input) return;
    const id = input.id;
    let min = -15;
    let max = 15;
    if (id === 'pos25') {
        max = 0;
    } else if (id === 'pos0') {
        min = 0;
    }
    if (id === 'kodice1' || id === 'kodice2') {
        min = 1;
        max = 6;
        if (input.value === '' || input.value == null) input.value = '1';
    } else {
        if (input.value === '' || input.value == null) input.value = '0';
    }

    function updateMark() {
        if (!mark) return;
        const v = parseInt(input.value || '0', 10);
        if (v > 0) mark.innerHTML = '&#9679;'.repeat(Math.min(v, 15));
        else if (v < 0) mark.innerHTML = '<b>&#9679;</b>'.repeat(Math.min(Math.abs(v), 15));
        else mark.textContent = '';
    }

    function setValue(newVal) {
        if (newVal > max) newVal = max;
        if (newVal < min) newVal = min;
        input.value = String(newVal);
        updateMark();
    }
    if (leftSpan) {
        leftSpan.style.cursor = 'pointer';
        leftSpan.addEventListener('click', () => {
            let v = parseInt(input.value || '0', 10);
            if (isNaN(v)) v = (id === 'kodice1' || id === 'kodice2') ? 1 : 0;
            if (id === 'pos1' || id === 'pos2' || id === 'pos3' || id === 'pos4' || id === 'pos5' || id === 'pos6' || id === 'pos7' || id === 'pos8' || id === 'pos9' || id === 'pos10' || id === 'pos11' || id === 'pos12' || id === 'pos25') {
                setValue(v - 1);
            } else {
                setValue(v + 1);
            }
        });
    }
    if (rightSpan) {
        rightSpan.style.cursor = 'pointer';
        rightSpan.addEventListener('click', () => {
            let v = parseInt(input.value || '0', 10);
            if (isNaN(v)) v = (id === 'kodice1' || id === 'kodice2') ? 1 : 0;
            if (id === 'pos1' || id === 'pos2' || id === 'pos3' || id === 'pos4' || id === 'pos5' || id === 'pos6' || id === 'pos7' || id === 'pos8' || id === 'pos9' || id === 'pos10' || id === 'pos11' || id === 'pos12' || id === 'pos25') {
                setValue(v + 1);
            } else {
                setValue(v - 1);
            }
        });
    }
    updateMark();
});

function adjustScore(s, delta) {
    const input = document.getElementById("koscore" + s);
    if (!input) return;
    let value = parseInt(input.value);
    value += delta;
    if (value > 21) value = 21;
    if (value < 0) value = 0;
    input.value = value;
}

async function pastePositionId() {
    try {
        const text = (await navigator.clipboard.readText()).trim().slice(0, 50);
        document.getElementById('paste-positionid').value = text;
    } catch (e) {
        mbtAlert(AlertClipboardUnavailable, 0);
    }
}

function decodeXGIDBoard(xgBoardStr) {
    const alphabet = "abcdefghijklmnopqrstuvwxyz";
    const board = new Array(26).fill(0);
    for (let i = 0; i < 26 && i < xgBoardStr.length; i++) {
        const ch = xgBoardStr[i];
        if (ch === '-') continue;
        const lower = ch.toLowerCase();
        const count = alphabet.indexOf(lower) + 1;
        if (count <= 0) continue;
        const isUpper = (ch === ch.toUpperCase());
        board[i] = isUpper ? count : -count;
    }
    return board;
}

function encodePositionId(board) {
    const anBoard = [new Array(25).fill(0), new Array(25).fill(0)];
    anBoard[0][24] = -board[0];
    anBoard[1][24] = board[25];
    for (let p = 1; p <= 24; p++) {
        if (board[p] > 0) anBoard[1][p - 1] = board[p];
        if (board[p] < 0) anBoard[0][24 - p] = -board[p];
    }
    let bits = [];
    for (let player = 0; player < 2; player++) {
        for (let point = 0; point < 25; point++) {
            for (let c = 0; c < anBoard[player][point]; c++) bits.push(1);
            bits.push(0);
        }
    }
    while (bits.length < 80) bits.push(0);
    bits = bits.slice(0, 80);
    const bytes = new Uint8Array(10);
    for (let i = 0; i < 80; i++)
        if (bits[i]) bytes[Math.floor(i / 8)] |= (1 << (i % 8));
    let bitStr = "";
    for (let i = 0; i < 10; i++) bitStr += bytes[i].toString(2).padStart(8, "0");
    bitStr = bitStr.padEnd(84, "0");
    const b64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let posId = "";
    for (let i = 0; i < 14; i++) posId += b64[parseInt(bitStr.slice(i * 6, i * 6 + 6), 2)];
    return posId;
}

async function checkXGID(rawId) {
    const playBtn = document.getElementById('submitko');
    if (playBtn) playBtn.disabled = true;

    const body = rawId.slice(5);
    const parts = body.split(':');
    if (parts.length < 9) {
        mbtAlert(AlertPosIDFalse, 0);
        if (validateBtn) validateBtn.innerHTML = originalLabel;
        if (playBtn) playBtn.disabled = false;
        return;
    }
    const [xgBoard, cubeStr, cubeOwnerStr, turnStr, diceStr, score1Str, score2Str, crawfordStr, matchLenStr] = parts;

    const boardRaw = decodeXGIDBoard(xgBoard);
    const board = boardRaw.map((_, i) => -boardRaw[25 - i]);
    if (board.every(v => v === 0)) {
        mbtAlert(AlertPosIDFalse, 0);
        if (validateBtn) validateBtn.innerHTML = originalLabel;
        if (playBtn) playBtn.disabled = false;
        return;
    }
    const gnubgPositionId = encodePositionId(board);

    const cubeValue = Math.pow(2, parseInt(cubeStr, 10) || 0);
    const cubeOwner = parseInt(cubeOwnerStr, 10) || 0;
    const matchLength = parseInt(matchLenStr, 10) || 0;
    const score1 = parseInt(score1Str, 10) || 0;
    const score2 = parseInt(score2Str, 10) || 0;
    const crawford = parseInt(crawfordStr, 10) || 0;
    const turnIsBottom = (turnStr === "1");
    const dice1 = diceStr && diceStr.length >= 1 ? parseInt(diceStr[0], 10) : 0;
    const dice2 = diceStr && diceStr.length >= 2 ? parseInt(diceStr[1], 10) : 0;

    await sequenceCommand("new game", SequenceTime);
    await sequenceCommand(`set matchlength ${matchLength}`, SequenceTime);
    await sequenceCommand("new match", SequenceTime);
    await sequenceCommand(`set score ${score2} ${score1}`, SequenceTime);
    await sequenceCommand("set cube use on", SequenceTime);
    await sequenceCommand(`set cube value ${cubeValue}`, SequenceTime);
    if (cubeOwner !== 0) {
        await sequenceCommand(cubeOwner === 1 ? "set cube owner somebody" : "set cube owner gnubg", SequenceTime);
    } else {
        await sequenceCommand("set cube center", SequenceTime);
    }
    await sequenceCommand(crawford === 1 ? "set crawford on" : "set crawford off", SequenceTime);
    await sequenceCommand(turnIsBottom ? "set turn somebody" : "set turn gnubg", SequenceTime);
    if (dice1 > 0 && dice2 > 0) {
        await sequenceCommand(`set dice ${dice1} ${dice2}`, SequenceTime);
    }
    await sequenceCommand("copy", SequenceTime);

    const copyOutput = lastCommandOutput;
    const matchIdMatch = copyOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);

    if (!matchIdMatch) {
        mbtAlert(AlertPosIDFalse, 0);
        if (validateBtn) validateBtn.innerHTML = originalLabel;
        if (playBtn) playBtn.disabled = false;
        return;
    }

    document.getElementById('paste-positionid').value = `${gnubgPositionId}:${matchIdMatch[1].trim()}`;
    await checkPositionId();
}

async function checkPositionId() {
    const rawId = document.getElementById('paste-positionid').value.trim();
    if (!rawId) {
        mbtAlert(AlertPosIDFalse, 0);
        return;
    }
    if (rawId.toUpperCase().startsWith('XGID=')) {
        await checkXGID(rawId);
        return;
    }
    const [posId, matchIdPart] = rawId.split(':');
    if (!posId) {
        mbtAlert(AlertPosIDFalse, 0);
        return;
    }
    const validateBtn = document.getElementById('checkPositionIdBtn');
    const originalLabel = validateBtn ? validateBtn.innerHTML : null;
    if (validateBtn) validateBtn.innerHTML = TextInProgress;
    const playBtn = document.getElementById('submitko');
    if (playBtn) playBtn.disabled = true;
    await sequenceCommand("copy", 200);
    const originalIdMatch = lastCommandOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
    const originalId = originalIdMatch ? originalIdMatch[1].trim() : null;
    const originalMatchIdMatch = lastCommandOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);
    const originalMatchId = originalMatchIdMatch ? originalMatchIdMatch[1].trim() : null;

    await sequenceCommand("set turn somebody", 200);
    await sequenceCommand("set board " + posId, 200);
    if (lastCommandOutput.includes("Illegal position")) {
        mbtAlert(AlertPosIDFalse, 0);
        if (originalMatchId) {
            await sequenceCommand("set matchid " + originalMatchId, 200);
        }
        if (originalId) {
            await sequenceCommand("set board " + originalId, 200);
        }
        if (validateBtn) validateBtn.innerHTML = originalLabel;
        if (playBtn) playBtn.disabled = false;
        return;
    }

    let capturedDice1 = 0,
        capturedDice2 = 0,
        capturedMatchLength = 0,
        capturedMyScore = 0,
        capturedOpponentScore = 0;
    let capturedCubeValue = 1;
    let capturedCubeOffered = false;

    if (matchIdPart) {
        await sequenceCommand("set matchid " + matchIdPart.trim(), 200);
        const steppedBackMatch = lastCommandOutput.match(/cube has been set to (\d+)/i);
        if (lastCommandOutput.toLowerCase().includes("cannot handle positions where a double has been offered") && steppedBackMatch) {
            capturedCubeValue = parseInt(steppedBackMatch[1], 10) * 2;
            capturedCubeOffered = true;
        } else {
            capturedCubeValue = lastCubeValueMBT || 1;
        }
        capturedDice1 = lastDice1MBT;
        capturedDice2 = lastDice2MBT;
        capturedMyScore = lastMyScoreMBT;
        capturedOpponentScore = lastOpponentScoreMBT;
        await sequenceCommand("copy", 200);
        const matchLenMatch = lastCommandOutput.match(/(\d+)\s*point match/i);
        capturedMatchLength = matchLenMatch ? parseInt(matchLenMatch[1], 10) : 0;
    }

    for (let i = 0; i <= 25; i++) {
        const sourceIndex = (i === 0) ? 25 : (i === 25) ? 0 : i;
        const value = (baseBoard && baseBoard[sourceIndex]) ? baseBoard[sourceIndex] : 0;
        const input = document.getElementById("pos" + i);
        const display = document.getElementById("display-" + i);
        if (input) input.value = value;
        if (display) {
            display.textContent = value;
            display.classList.remove("white", "black");
            if (value > 0) display.classList.add("white");
            if (value < 0) display.classList.add("black");
        }
    }

    if (matchIdPart) {
        if (capturedDice1 > 0 && capturedDice2 > 0) {
            document.getElementById("kodice1").value = capturedDice1;
            document.getElementById("kodice2").value = capturedDice2;
        }
        if (typeof capturedMatchLength === 'number') {
            document.getElementById("koscore3").value = capturedMatchLength;
        }
        if (typeof capturedOpponentScore === 'number') {
            document.getElementById("koscore1").value = capturedOpponentScore;
        }
        if (typeof capturedMyScore === 'number') {
            document.getElementById("koscore2").value = capturedMyScore;
        }
        document.getElementById("kocube1").value = (capturedCubeValue === 1) ? 64 : capturedCubeValue;
        document.getElementById("kocubeO1").value = capturedCubeOffered ? "GNUbg" : "Me";
    }
    if (originalMatchId) {
        await sequenceCommand("set matchid " + originalMatchId, 200);
    }
    if (originalId) {
        await sequenceCommand("set board " + originalId, 200);
    }
    if (validateBtn) {
        validateBtn.innerHTML = TextDone;
        setTimeout(() => {
            validateBtn.innerHTML = originalLabel;
        }, 1000);
    }
    if (playBtn) playBtn.disabled = false;
}

function adjustCube(s, delta) {
    const input = document.getElementById("kocube" + s);
    if (!input) return;
    const cubeSteps = [64, 2, 4, 8, 16, 32];
    let value = parseInt(input.value);
    let index = cubeSteps.indexOf(value);
    if (index === -1) index = cubeSteps.length - 1;
    index += (delta > 0 ? 1 : -1);
    if (index < 0) index = 0;
    if (index > cubeSteps.length - 1) index = cubeSteps.length - 1;
    input.value = cubeSteps[index];
}

function adjustCubeO(s, delta) {
    const input = document.getElementById("kocubeO" + s);
    if (!input) return;
    let value = input.value;
    if (value === "GNUbg") {
        value = TextMe;
    } else {
        value = "GNUbg";
    }
    input.value = value;
}

document.getElementById("submitko").addEventListener("click", () => {
    clearMoveHints();
    moveDraft.from = null;
    moveDraft.moves = [];
    updateCommandText();
    (async () => {
        customplay = 1;
        let savedclockForCustom;
        try {
            savedclockForCustom = localStorage.getItem(CLOCK_KEY) || 'counter';
        } catch (e) {
            savedclockForCustom = 'counter';
        }
        isCounterClockwise = (savedclockForCustom === 'counter');
        const backgammonCanvasForCustom = document.getElementById('backgammonBoard');
        if (backgammonCanvasForCustom) {
            backgammonCanvasForCustom.classList.toggle('counter-clockwise', isCounterClockwise);
        }
        document.getElementById('submitko').innerHTML = TextInProgress;
        let koboard = [];
        const koboardRaw = [];
        for (let i = 0; i <= 25; i++) {
            let v = parseInt(document.getElementById("pos" + i).value || "0", 10);
            koboardRaw.push(v);
        }
        const cubeOwnerIsGnubg = document.getElementById('kocubeO1') && document.getElementById('kocubeO1').value === "GNUbg";
        if (cubeOwnerIsGnubg) {
            koboard.push(...koboardRaw.slice().reverse().map(v => -v));
        } else {
            koboard.push(...koboardRaw);
        }
        const allZero = koboard.every(v => v === 0);
        const hasPositive = koboard.some(v => v > 0);
        const hasNegative = koboard.some(v => v < 0);
        const sumPositive = koboard.filter(v => v > 0).reduce((a, b) => a + b, 0);
        const sumNegative = koboard.filter(v => v < 0).reduce((a, b) => a + b, 0);
        if (allZero) {
            mbtAlert(AlertSpecify, 0);
            document.getElementById('submitko').innerHTML = TextPlayThis;
            return;
        }
        if (!hasPositive || !hasNegative) {
            mbtAlert(AlertLeast, 0);
            document.getElementById('submitko').innerHTML = TextPlayThis;
            return;
        }
        if (sumPositive > 15) {
            mbtAlert(AlertMany, 0);
            document.getElementById('submitko').innerHTML = TextPlayThis;
            return;
        }
        if (sumNegative < -15) {
            mbtAlert(AlertMany, 0);
            document.getElementById('submitko').innerHTML = TextPlayThis;
            return;
        }
        koboard = koboard.join(" ");
        // --- 2. Récupérer les dés
        let cdice1 = parseInt(document.getElementById('kodice1').value);
        let cdice2 = parseInt(document.getElementById('kodice2').value);
        if (!cdice1 || cdice1 < 1 || cdice1 > 6 || !cdice2 || cdice2 < 1 || cdice2 > 6) {
            mbtAlert(AlertDice, 0);
            document.getElementById('submitko').innerHTML = TextPlayThis;
            return;
        }
        const cDicePlus = cdice1;
        const cDiceMoins = cdice2;
        cdice1 = Math.max(cDicePlus, cDiceMoins);
        cdice2 = Math.min(cDicePlus, cDiceMoins);
        finalDice1 = cdice1;
        finalDice2 = cdice2;
        let finalCubeValue;
        let finalCubeStake = 1;
        if (IsItCube === 1) {
            const cubeInput = document.getElementById('kocube1');
            const cubeOwnerInput = document.getElementById('kocubeO1');
            let cubeValueNumeric = parseInt(cubeInput.value);
            finalCubeStake = (cubeValueNumeric === 64) ? 1 : cubeValueNumeric;
            const cubeOwnedByGnubg = cubeOwnerInput && cubeOwnerInput.value === "GNUbg";
            if (cubeOwnedByGnubg && finalCubeStake === 1) {
                mbtAlert(AlertPosIDFalse, 0);
                document.getElementById('submitko').innerHTML = TextPlayThis;
                return;
            }
            finalCubeValue = cubeOwnedByGnubg ? "T" : "D";
            let cscoreGnu = parseInt(document.getElementById('koscore1').value) || 0;
            let cscoreUser = parseInt(document.getElementById('koscore2').value) || 0;
            let cmatchLen = parseInt(document.getElementById('koscore3').value) || 0;
            if (cmatchLen === 0) {
                if (cscoreGnu > 0 || cscoreUser > 0) {
                    mbtAlert(AlertScoreMoney, 0);
                    document.getElementById('submitko').innerHTML = TextPlayThis;
                    return;
                }
            } else {
                if (cscoreGnu >= cmatchLen || cscoreUser >= cmatchLen) {
                    mbtAlert(AlertScoreMoney, 0);
                    document.getElementById('submitko').innerHTML = TextPlayThis;
                    return;
                }
                if ((cmatchLen - cscoreGnu === 1) && finalCubeValue === "T") {
                    mbtAlert(AlertScore, 0);
                    document.getElementById('submitko').innerHTML = TextPlayThis;
                    return;
                }
                if ((cmatchLen - cscoreUser === 1) && finalCubeValue === "D") {
                    mbtAlert(AlertScore, 0);
                    document.getElementById('submitko').innerHTML = TextPlayThis;
                    return;
                }
            }
            window.gnubgScore = cscoreGnu;
            window.somebodyScore = cscoreUser;
            window.limitLength = cmatchLen;
        }
        // --- 3. Récupérer le position id
        await sequenceCommand("new game", SequenceTime);
        await sequenceCommand(finalCubeValue === "T" ? "set turn gnubg" : "set turn somebody", SequenceTime);
        await sequenceCommand("copy", SequenceTime);
        await sequenceCommand(`set board simple ${koboard}`, SequenceTime);
        await sequenceCommand("copy", SequenceTime);
        const finalcopyOutput = lastCommandOutput;
        const positionMatch = finalcopyOutput.match(/Position ID\s*:\s*([A-Za-z0-9+/]+)/i);
        if (positionMatch) {
            window.positionID = positionMatch[1].trim();
        }
        if (IsItCube === 1) {
            await sequenceCommand(`set matchlength ${window.limitLength}`, SequenceTime);
            await sequenceCommand("new match", SequenceTime);
            await sequenceCommand(`set score ${window.gnubgScore} ${window.somebodyScore}`, SequenceTime);
            await sequenceCommand("set cube use on", SequenceTime);
            await sequenceCommand("set beavers 0", SequenceTime);
            await sequenceCommand("set crawford off", SequenceTime);
            await sequenceCommand(window.limitLength === 0 ? "set jacoby on" : "set jacoby off", SequenceTime);
            await sequenceCommand("set player gnubg human", SequenceTimeMove);
            await sequenceCommand("set player somebody human", SequenceTimeMove);
            await sequenceCommand(finalCubeValue === "T" ? "set turn gnubg" : "set turn somebody", SequenceTime);
            await sequenceCommand(`set board simple ${koboard}`, SequenceTime);
            await sequenceCommand("set dice 0 0", SequenceTime);
            await sequenceCommand("copy", SequenceTime);
            const finalcopyOutput = lastCommandOutput;
            const positionMatch2 = finalcopyOutput.match(/Match ID\s*:\s*([A-Za-z0-9+/]+)/i);
            if (positionMatch2) window.positionMatch = positionMatch2[1].trim();
            if (finalCubeValue === "D") {
                const cubeCheckValue = (finalCubeStake && finalCubeStake > 1) ? finalCubeStake : 1;
                await sequenceCommand("set cube center", SequenceTime);
                await sequenceCommand(`set cube value ${cubeCheckValue}`, SequenceTime);
                if (cubeCheckValue > 1) {
                    await sequenceCommand("set cube owner somebody", SequenceTime);
                }
                await sequenceCommand("set turn somebody", SequenceTime);
            } else {
                const cubeCheckStart = (finalCubeStake && finalCubeStake > 2) ? finalCubeStake / 2 : 1;
                await sequenceCommand("set cube center", SequenceTime);
                await sequenceCommand(`set cube value ${cubeCheckStart}`, SequenceTime);
                if (cubeCheckStart > 1) {
                    await sequenceCommand("set cube owner gnubg", SequenceTime);
                }
                await sequenceCommand("set turn gnubg", SequenceTime);
                await sequenceCommand("double", SequenceTime);
            }
            await sequenceCommand("hint", SequenceTime);
            if (lastCommandOutput.includes("You cannot double")) {
                mbtAlert(AlertDeadCube, 0);
                document.getElementById('submitko').innerHTML = TextPlayThis;
                return;
            }
        }
        // --- 4. Lancer simulation
        if (IsItCube === 0) {
            PlayShareCP(finalDice1, finalDice2, window.positionID);
            document.getElementById('run_simulation').disabled = true;
        } else if (IsItCube === 1) {
            PlayShareCube(window.positionMatch, window.positionID, window.gnubgScore, window.somebodyScore, window.limitLength, finalCubeValue, finalCubeStake);
            document.getElementById('run_simulationcube').disabled = true;
        }
        // --- 5. Affichage
        document.getElementById('submitko').innerHTML = TextPlayThis;
        const helpModalContent = document.querySelector('#helpModal .modal-content');
        if (helpModalContent) {
            helpModalContent.scrollTop = 0;
        }
        hideModal('helpModal');
        const modalgame = document.getElementById('gameListModal');
        if (modalgame) {
            if (window.getComputedStyle(modalgame).display !== 'none') {
                modalgame.style.display = 'none';
            }
        }
        const modalhint = document.getElementById('hintsListModal');
        if (modalhint) {
            if (window.getComputedStyle(modalhint).display !== 'none') {
                modalhint.style.display = 'none';
            }
        }
        document.getElementById('mbt-button').disabled = false;
        document.getElementById('tutoModal').style.display = 'none';
        setSubmitMode();
    })();
});


// ###########
// ### SUBMIT ###
// ###########

// *********************
// Submit CheckerPlay
// *********************
const runButton = document.getElementById('run_simulation');
const submitButton = document.getElementById('key-button-submit');

function setRunButtonState(state) {
    if (runButton) {
        runButton.disabled = state;
    }
}

function setSubmitButtonState(state) {
    if (submitButton) {
        submitButton.disabled = state;
    }
}
const commandForm = document.getElementById('command_form');
const actionButton = document.getElementById('key-button-submit');

function setRetryMode() {
    actionButton.value = TextRetry;
}

function setSubmitMode() {
    actionButton.value = TextSubmit;
}
window.addEventListener("load", function() {
    setSubmitButtonState(true);
    let form = document.getElementById("command_form");
    form.addEventListener("submit", async function(event) {
        event.preventDefault();
        // --- 0. Aiguillage ---
        if (actionButton.value === TextRetry) {
            document.querySelector('button[data-key="clear"]').disabled = false;
            await sequenceCommand(`set board ${window.positionID}`, SequenceTime);
            await sequenceCommand("set turn somebody", SequenceTime);
            await sequenceCommand("show board", SequenceTime);
            boardReadyForInput = true;
            const commandInput = document.getElementById('command_text');
            commandInput.value = '';
            moveDraft.from = null;
            moveDraft.moves = [];
            await sequenceCommand(`set dice ${finalDice1} ${finalDice2}`, SequenceTime);
            initDice(finalDice1, finalDice2);
            resetPreviewBoard();
            updateCommandText();
            customplay = 1;
            document.getElementById('hintslist').disabled = true;
            const run_anwserSpan2 = document.getElementById("run_anwser");
            run_anwserSpan2.innerHTML = TextTurn;
            setSubmitMode();
            return;
        }
        const commandTextElement = document.getElementById("command_text");
        const runAnswerElement = document.getElementById("run_anwser");
        const moveHintsElement = document.getElementById("move_hints");
        const userCommand = commandTextElement.value.trim().toUpperCase();
        const isDecomposedMove = countMoves(userCommand) > 1;
        const baseCondensedCommand = condenseMove(userCommand);
        // --- 1. Vérifier si le champ est vide ---
        if (!userCommand) {
            mbtAlert(AlertEmpty, 0);
            return;
        }
        // --- 2. Vérifier le format ---
        const pointPattern = "(BAR|OFF|[1-9]|1[0-9]|2[0-4])";
        const fullCommandRegex = new RegExp("^" + pointPattern + "\\/" + pointPattern + "(\\s" + pointPattern + "\\/" + pointPattern + "){0,3}$", "i");
        if (!fullCommandRegex.test(userCommand)) {
            mbtAlert(AlertInvalid, 0);
            return;
        }
        // --- 3. Soumettre le coup au moteur et vérifier s'il est légal ---
        await sequenceCommand(`move ${userCommand}`, SequenceTimeMove);
        const moveOutput = lastCommandOutput;
        if (moveOutput.includes("Illegal or unparsable move.")) {
            mbtAlert(AlertIllegal, 0);
            setSubmitButtonState(false);
            return;
        }
        // --- 4. Normaliser, comparer et déterminer le rank ---
        let normalizedHint1 = "";
        if (Array.isArray(hints) && hints[0] && typeof hints[0].move === "string") {
            normalizedHint1 = normalizeMove(hints[0].move.replace(/\*/g, '').trim());
        }
        const condensedUserCommand = condenseMove(userCommand);
        const normalizedUserCommand = normalizeMove(condensedUserCommand);
        let userRank = -1;
        let userRank2 = -1;
        const MAX_RANK = 10;
        let potentialRanks = [];
        const normalizedComparisonHintsWithoutAsterisks = normalizedComparisonHints.map(hint => {
            return hint.replace(/\*/g, '').trim();
        });
        for (let i = 0; i < normalizedComparisonHintsWithoutAsterisks.length && i < MAX_RANK; i++) {
            if (baseCondensedCommand === normalizedComparisonHintsWithoutAsterisks[i]) {
                potentialRanks.push(i + 1);
            }
        }
        if (potentialRanks.length === 1) {
            const rank = potentialRanks[0];
            const originalHint = normalizedComparisonHints[rank - 1];
            const hasAsterisk = originalHint.includes('*');
            const rawHintItem = rawHintsForEquity[rank - 1];
            if (hasAsterisk && rawHintItem && isDecomposedMove) {
                const userParts = userCommand.toUpperCase().replace(/\*/g, '').trim().split(/\s+/);
                const userIntermediates = new Set();
                userParts.forEach(part => {
                    const pts = part.split('/');
                    if (pts.length === 2) userIntermediates.add(pts[1]);
                });
                const hitMatch = rawHintItem.move.match(/(?:BAR|\d+)\/(\d+)\*/i);
                const hitPoint = hitMatch ? hitMatch[1].toUpperCase() : null;
                if (hitPoint && !userIntermediates.has(hitPoint)) {
                    userRank = -1;
                } else {
                    userRank = rank;
                }
            } else {
                userRank = rank;
            }
        } else if (potentialRanks.length > 1) {
            let found = false;
            const userParts = userCommand.toUpperCase().replace(/\*/g, '').trim().split(/\s+/);
            const userIntermediates = new Set();
            userParts.forEach(part => {
                const pts = part.split('/');
                if (pts.length === 2) userIntermediates.add(pts[1]);
            });
            for (const rank of potentialRanks) {
                const rawHintItem = rawHintsForEquity[rank - 1];
                const originalHint = normalizedComparisonHints[rank - 1];
                const hasAsterisk = originalHint.includes('*');
                if (hasAsterisk && rawHintItem) {
                    const hitMatch = rawHintItem.move.match(/(?:BAR|\d+)\/(\d+)\*/i);
                    const hitPoint = hitMatch ? hitMatch[1].toUpperCase() : null;
                    if (hitPoint && userIntermediates.has(hitPoint)) {
                        userRank = rank;
                        found = true;
                        break;
                    }
                } else if (!hasAsterisk) {
                    const rawHitPoints = rawHintsForEquity
                        .filter((_, ri) => normalizedComparisonHints[ri] && normalizedComparisonHints[ri].includes('*'))
                        .flatMap(rhi => {
                            const m = rhi.move.match(/(?:BAR|\d+)\/(\d+)\*/i);
                            return m ? [m[1].toUpperCase()] : [];
                        });
                    const userPassedThroughHit = rawHitPoints.some(hp => userIntermediates.has(hp));
                    if (!userPassedThroughHit) {
                        userRank = rank;
                        found = true;
                        break;
                    }
                }
            }
            if (!found) {
                userRank = potentialRanks[0];
            }
        } else {
            userRank = -1;
        }
        lastUserRank = userRank;
        window.lastUserMove = userCommand;
        let equityLossValue = null;
        if (userRank >= 1 && userRank <= rawHintsForEquity.length) {
            const matched = rawHintsForEquity[userRank - 1];
            if (matched && typeof matched.eq !== 'undefined') {
                const parsed = parseFloat(matched.eq.toString().replace(/\s+/g, ''));
                if (!isNaN(parsed)) equityLossValue = parsed;
            }
        } else {
            const matched = rawHintsForEquity[rawHintsForEquity.length - 1];
            if (matched && typeof matched.eq !== 'undefined') {
                const parsed = parseFloat(matched.eq.toString().replace(/\s+/g, ''));
                if (!isNaN(parsed)) equityLossValue = parsed;
            }
        }
        window.lastEqLoss = equityLossValue;
        // --- 5. Classification de l'erreur ---
        const hint1Display = normalizedComparisonHints[0] ? normalizedComparisonHints[0] : "N/A";
        userRank2 = userRank;
        window.lastErrorClassification = null;
        if (window.lastCopyOutput && window.lastHintOutput) {
            try {
                const allClassifications = analyzeHints(
                    window.positionID,
                    window.lastHintOutput,
                    "X",
                    userCommand,
                    window.currentGameType
                );
                const userClass = userRank2 >= 1 ?
                    allClassifications.find(r => r.hintIndex === userRank2) :
                    allClassifications.find(r => r.hintIndex === 'other');
                if (userClass) {
                    window.lastErrorClassification = {
                        main: userClass.main,
                        sub: userClass.sub,
                        secondaryLabel: userClass.secondaryLabel
                    };
                }
            } catch (e) {
                window.lastErrorClassification = null;
            }
        }
        // --- 5.1. Affichage du résultat ---
        const buildClassSuffix = () => {
            if (!window.lastErrorClassification) return "";
            const {
                main,
                sub,
                secondaryLabel
            } = window.lastErrorClassification;
            const wordingMap = {
                "Minor optimization": AnalCat1,
                "Safety error": AnalCat2,
                "Missed attacking opportunity": AnalCat3,
                "Structural miss": AnalCat4,
                "Racing inefficiency": AnalCat5,
                "Passive error": AnalCat6,
                "Positional mis-evaluation": AnalCat7,
                "Slight positional adjustment": AnalSub1,
                "Major strategic error": AnalSub2,
                "Gives up initiative / Overly cautious": AnalSub3,
                "Unnecessary blot": AnalSub4,
                "Vulnerable to hit": AnalSub5,
                "Missed obvious hit": AnalSub6,
                "Passive in dynamic position": AnalSub7,
                "Breaks prime": AnalSub8,
                "Missed point consolidation": AnalSub9,
                "Loss of defensive point": AnalSub10,
                "Non-optimal pip gain": AnalSub11,
                "Slight pip adjustment": AnalSub12,
                "Equivalent move": AnalSub13,
                "Significant pip loss": AnalSub14,
                "Inefficient bearing off": AnalSub15,
                "Missed tactical hit": AnalSub16,
                "Loss of timing": AnalSub17,
                "Loss of containment": AnalSub18,
                "Suboptimal hit / Wrong target": AnalSub19,
                "Failed escape / Loss of anchor": AnalSub20,
                "Missed prime consolidation": AnalSub21,
                "Loss of structural point": AnalSub22,
                "Missed attacking opportunity": AnalSub23,
                "Suboptimal hit / Incomplete attack": AnalSub24,
                "Preserves prime structure": AnalSub25,
                "Preserves key structure": AnalSub26,
                "Builds the prime": AnalSub27,
                "Builds the key point": AnalSub28,
                "Secures the anchor": AnalSub29,
                "Escapes safely": AnalSub30,
                "Plays it safe": AnalSub31,
                "Avoids unnecessary risk": AnalSub32,
                "Seizes the attack": AnalSub33,
                "Finds the right target": AnalSub34,
                "Completes the attack": AnalSub35,
                "Maximizes racing efficiency": AnalSub36,
                "Optimal bear-off": AnalSub37,
                "Maintains containment": AnalSub38,
                "Preserves timing": AnalSub39,
                "Seizes the initiative": AnalSub40,
                "Reads the position correctly": AnalSub41,
                "No single dominant reason — just the best overall balance": AnalSub42,
                "Solid all-round choice": AnalSub43,
                "Too few alternatives to draw a clear lesson from": AnalSub44
            };
            const translatedMain = wordingMap[main] || main;
            const translatedSub = wordingMap[sub] || sub;
            const translatedSecondary = wordingMap[secondaryLabel] || secondaryLabel;
            if (showclassboard) {
                const hasOverlap = secondaryLabel !== null && secondaryLabel !== undefined;
                const alertMsg = hasOverlap ?
                    `${AnalSub0} ${translatedSecondary}` :
                    "";
                const overlapIcon = hasOverlap ?
                    ` <span style="cursor:pointer;font-weight:800;"
							 onclick="mbtAlert('${alertMsg.replace(/'/g, "\\'")}', 0)">&nbsp;+&nbsp;</span>` :
                    "";
                const isBestMove = main === "Best move";
                const mainLine = isBestMove ?
                    (sub ? translatedSub : '') :
                    `${translatedMain}${sub ? ' - ' + translatedSub : ''}`;
                if (!mainLine) return "";
                return `
						<br/>
						<span style="font-size:0.85em;opacity:0.75;">
							${mainLine}
							${overlapIcon}
						</span>
					`;
            } else {
                return ``;
            }
        };
        const whyLink = (window.BGTutor && window.positionID) ? ' <a class="tutor-why" onclick="showhintslist()">Why?</a>' : '';
        if (userRank === 1) {
            runAnswerElement.innerHTML = TextCongrat + buildClassSuffix() + whyLink;
        } else if (userRank > 1 && userRank <= MAX_RANK && equityLossValue === 0) {
            runAnswerElement.innerHTML = TextCongratTie + buildClassSuffix() + whyLink;
        } else if (userRank > 1 && userRank <= MAX_RANK) {
            if (userRank == 2) {
                userRank = userRank + TextSecond;
            } else if (userRank == 3) {
                userRank = userRank + TextThird;
            } else {
                userRank = userRank + TextThen;
            }
            runAnswerElement.innerHTML =
                userRank + TextBestmove + equityLossValue.toFixed(3) + "). " + TextPerfectwas +
                buildClassSuffix() + whyLink;
        } else {
            runAnswerElement.innerHTML = TextNotranked + TextPerfectwas + buildClassSuffix() + whyLink;
        }
        // --- 6. mise à jour des stats ---
        const gameTypeToLog = window.currentGameType || getGameTypeSettings().type;
        if (customplay == 0) {
            updateStats(userRank2, gameTypeToLog, equityLossValue);
        }
        // --- 7. annuler le move ---
        await sequenceCommand("set turn somebody", SequenceTime);
        document.getElementById('hintslist').disabled = false;
        // --- 9. bloquer clic ---
        boardReadyForInput = false;
        document.querySelector('button[data-key="clear"]').disabled = true;
        // --- 10. Replay Blunder ---
        if (currentReplayData && window.positionID && window.positionID.trim() === currentReplayData.posId.trim()) {
            const isStillBlunder = (equityLossValue <= blunderThreshold);
            let stats;
            try {
                stats = JSON.parse(localStorage.getItem(STATS_KEY)) || getInitialStats();
            } catch (e) {
                stats = getInitialStats();
            }
            stats.checkerBlunderLogs = stats.checkerBlunderLogs.filter(log => {
                return !log.includes(currentReplayData.posId.trim());
            });
            if (isStillBlunder) {
                try {
                    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
                } catch (e) {}
                updateBlunders(currentReplayData.tries + 1);
                mbtAlert(AlertRetryAgain, 0);
            } else {
                try {
                    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
                } catch (e) {}
                mbtAlert(AlertNoRetry, 0);
            }
            currentReplayData = null;
            displayBlunders();
            updateBlunderBadge();
            if (navContext && navContext.source === 'blunder') {
                navContext.rank -= 1;
                updateNavArrows();
            }
        }
        // --- 10. Passer en retry ---
        setRetryMode();
    });
    const emptyBoard = new Array(26).fill(0);
    drawBoard(true, emptyBoard, 0, 0, 0, 0, 0, 0, 1, false, false, 0, 0, 0, false, false, 0);
});

// **************************
// Classification CheckerPlay
// **************************
function parseBoard(positionID) {
    if (!positionID || typeof positionID !== 'string') {
        return null;
    }
    let binary;
    try {
        binary = atob(positionID.replace(/-/g, '+').replace(/_/g, '/'));
        if (binary.length < 10) throw new Error("Position ID too short");
    } catch (e) {
        return null;
    }
    const bytes = Array.from(binary).map(c => c.charCodeAt(0));
    let bits = [];
    for (let i = 0; i < 10; i++) {
        for (let b = 0; b < 8; b++) {
            bits.push((bytes[i] >> b) & 1);
        }
    }
    const state = {
        board: Array(24).fill(0).map(() => ({
            X: 0,
            O: 0
        })),
        bar: {
            X: 0,
            O: 0
        }
    };
    let bitPos = 0;
    for (let point = 23; point >= 0; point--) {
        let count = 0;
        while (bits[bitPos] === 1) {
            count++;
            bitPos++;
        }
        bitPos++;
        state.board[point].O = count;
    }
    let barO = 0;
    while (bits[bitPos] === 1) {
        barO++;
        bitPos++;
    }
    bitPos++;
    state.bar.O = barO;
    for (let point = 0; point <= 23; point++) {
        let count = 0;
        while (bits[bitPos] === 1) {
            count++;
            bitPos++;
        }
        bitPos++;
        state.board[point].X = count;
    }
    let barX = 0;
    while (bits[bitPos] === 1) {
        barX++;
        bitPos++;
    }
    bitPos++;
    state.bar.X = barX;
    return state;
}

function simulateMoves(initialState, moves, player) {
    let state = JSON.parse(JSON.stringify(initialState));
    let opp = player === "X" ? "O" : "X";
    let hitsDealt = 0;
    let checkersBoredOff = 0;
    let hitPoints = [];
    moves.forEach(moveStr => {
        let count = 1;
        let m = moveStr.toLowerCase();
        const countMatch = m.match(/\((\d+)\)/);
        if (countMatch) {
            count = parseInt(countMatch[1], 10);
            m = m.replace(countMatch[0], "");
        }
        m = m.replace(/\*/g, "");
        let parts = m.split("/");
        if (parts.length < 2) return;
        for (let i = 0; i < count; i++) {
            if (parts[0] === "bar" || parts[0] === "b") {
                if (state.bar[player] <= 0) {
                    break;
                }
                state.bar[player]--;
            } else {
                let f = parseInt(parts[0], 10) - 1;
                if (!state.board[f] || state.board[f][player] <= 0) {
                    break;
                }
                state.board[f][player]--;
            }
            for (let hop = 1; hop < parts.length; hop++) {
                if (parts[hop] === "off" || parts[hop] === "0") {
                    checkersBoredOff++;
                } else {
                    let t = parseInt(parts[hop], 10) - 1;
                    if (state.board[t]) {
                        if (state.board[t][opp] === 1) {
                            state.board[t][opp] = 0;
                            state.bar[opp]++;
                            hitsDealt++;
                            hitPoints.push(t);
                        }
                        if (hop === parts.length - 1) {
                            state.board[t][player]++;
                        }
                    }
                }
            }
        }
    });

    state.hitsDealt = hitsDealt;
    state.checkersBoredOff = checkersBoredOff;
    state.hitPoints = hitPoints;
    return state;
}

function determinePhase(state, player, oppPip, bestGammons = null) {
    const opp = player === "X" ? "O" : "X";
    let checkersOutsideHome = state.bar[player];
    if (player === "X") {
        for (let i = 6; i < 24; i++) checkersOutsideHome += state.board[i].X;
    } else {
        for (let i = 0; i < 17; i++) checkersOutsideHome += state.board[i].O;
    }
    if (checkersOutsideHome <= 3) return "bearoff";

    let minX = 24,
        maxX = -1,
        minO = 24,
        maxO = -1;
    for (let i = 0; i < 24; i++) {
        if (state.board[i].X > 0) {
            minX = Math.min(minX, i);
            maxX = Math.max(maxX, i);
        }
        if (state.board[i].O > 0) {
            minO = Math.min(minO, i);
            maxO = Math.max(maxO, i);
        }
    }
    if (state.bar.X > 0) maxX = 24;
    if (state.bar.O > 0) minO = -1;

    if (maxX < minO) {
        const pipGap = typeof oppPip === 'number' ? Math.abs((oppPip || 0)) : 0;
        if (pipGap > 15) return "race";
        if (bestGammons !== null && bestGammons.winG <= 0.005 && bestGammons.loseG <= 0.005) return "race";
        return "middle";
    }
    return "middle";
}

function extractFeatures(state, player) {
    let opp = player === "X" ? "O" : "X";
    let blots = 0,
        oppBlots = 0,
        primes = 0,
        anchors = 0,
        homePoints = 0;
    let backCheckers = 0,
        pip = 0;
    let contact = 0,
        consolidation = 0,
        exposedBlots = 0,
        hitOpportunity = 0;
    let checkersOnBoard = 0;
    let hitsDealt = state.hitsDealt || 0;
    let checkersBoredOff = state.checkersBoredOff || 0;
    let hitPoints = state.hitPoints || [];
    let pointValue = 0,
        goldenPointHeld = false;

    let longestPrime = 0,
        currentRun = 0;
    for (let i = 0; i < 24; i++) {
        if (state.board[i][player] >= 2) {
            currentRun++;
            longestPrime = Math.max(longestPrime, currentRun);
        } else {
            currentRun = 0;
        }
    }

    for (let i = 0; i < 24; i++) {
        let p = state.board[i][player];
        let o = state.board[i][opp];
        checkersOnBoard += p;

        if (p === 1) {
            blots++;
            let isExposed = false;
            if (player === "X") {
                if (state.bar[opp] > 0 && i <= 5) isExposed = true;
                if (!isExposed) {
                    for (let j = Math.max(i - 12, 0); j < i; j++) {
                        if (state.board[j][opp] > 0) {
                            isExposed = true;
                            break;
                        }
                    }
                }
            } else {
                if (state.bar[opp] > 0 && i >= 18) isExposed = true;
                if (!isExposed) {
                    for (let j = i + 1; j <= Math.min(i + 12, 23); j++) {
                        if (state.board[j][opp] > 0) {
                            isExposed = true;
                            break;
                        }
                    }
                }
            }
            if (isExposed) exposedBlots++;
        }

        if (o === 1) {
            oppBlots++;
            let canHit = false;
            if (player === "X") {
                if (state.bar[player] > 0 && i >= 18) canHit = true;
                if (!canHit) {
                    for (let j = i + 1; j <= Math.min(i + 12, 23); j++) {
                        if (state.board[j][player] > 0) {
                            canHit = true;
                            break;
                        }
                    }
                }
            } else {
                if (state.bar[player] > 0 && i <= 5) canHit = true;
                if (!canHit) {
                    for (let j = Math.max(i - 12, 0); j < i; j++) {
                        if (state.board[j][player] > 0) {
                            canHit = true;
                            break;
                        }
                    }
                }
            }
            if (canHit) hitOpportunity++;
        }

        if (p >= 2) {
            if (player === "X") {
                if (i >= 17 && i <= 23) anchors++;
                else if (i >= 0 && i <= 5) homePoints++;
                else primes++;
            } else {
                if (i >= 0 && i <= 6) anchors++;
                else if (i >= 18 && i <= 23) homePoints++;
                else primes++;
            }
            const relativeIndex = player === "X" ? (i + 1) : (24 - i);
            if (relativeIndex === 5) {
                pointValue += 5;
                goldenPointHeld = true;
            } else if (relativeIndex === 7) {
                pointValue += 4;
            } else if (relativeIndex <= 6) {
                pointValue += 3;
            } else {
                pointValue += 1;
            }
        }

        if (p >= 3) consolidation++;

        if (player === "X") {
            pip += p * (i + 1);
            if (i >= 18) backCheckers += p;
            for (let j = 0; j < i; j++) {
                if (state.board[j][opp] > 0) {
                    contact++;
                    break;
                }
            }
        } else {
            pip += p * (24 - i);
            if (i <= 5) backCheckers += p;
            for (let j = 23; j > i; j--) {
                if (state.board[j][opp] > 0) {
                    contact++;
                    break;
                }
            }
        }
    }

    pip += state.bar[player] * 25;
    checkersOnBoard += state.bar[player];
    const checkersOff = 15 - checkersOnBoard + checkersBoredOff;

    return {
        blots,
        oppBlots,
        primes,
        anchors,
        homePoints,
        longestPrime,
        backCheckers,
        pip,
        contact,
        consolidation,
        exposedBlots,
        hitOpportunity,
        checkersOff,
        hitsDealt,
        pointValue,
        goldenPointHeld,
        hitPoints
    };
}

function classifyMove(initialFeat, bestFeat, testFeat, eqDiff, gamePhase, bestEq = 0, oppOnBar = false, oppLongestPrime = 0) {
    if (typeof eqDiff !== 'number' || !isFinite(eqDiff)) {
        eqDiff = 0;
    }
    const dHitsDealt = bestFeat.hitsDealt - testFeat.hitsDealt;
    const IS_MINOR = eqDiff >= -0.030 && !(dHitsDealt > 0 && eqDiff <= -0.020);
    const IS_BLUNDER = eqDiff <= -0.200;

    if (!IS_MINOR && eqDiff >= -0.030 && eqDiff < 0 && bestEq <= -0.800) {
        return {
            main: "Passive error",
            sub: "Major strategic error",
            scores: {}
        };
    }

    const dPip = testFeat.pip - bestFeat.pip;
    const dExposed = testFeat.exposedBlots - bestFeat.exposedBlots;
    const dBlots = testFeat.blots - bestFeat.blots;
    const dBack = testFeat.backCheckers - bestFeat.backCheckers;
    const dPrimes = bestFeat.primes - testFeat.primes;
    const dAnchors = bestFeat.anchors - testFeat.anchors;
    const dConsol = bestFeat.consolidation - testFeat.consolidation;
    const dOff = testFeat.checkersOff - bestFeat.checkersOff;
    const dLongestPrime = bestFeat.longestPrime - testFeat.longestPrime;
    const dPointValue = bestFeat.pointValue - testFeat.pointValue;
    const dPointValueVsInit = initialFeat.pointValue - testFeat.pointValue;
    const losesGoldenPoint = initialFeat.goldenPointHeld &&
        bestFeat.goldenPointHeld &&
        !testFeat.goldenPointHeld;

    const bestHitPoints = bestFeat.hitPoints || [];
    const testHitPoints = testFeat.hitPoints || [];
    const hitsSameTarget = testHitPoints.length > 0 &&
        bestHitPoints.length > 0 &&
        testHitPoints.some(p => bestHitPoints.includes(p));
    const incompleteAttack = hitsSameTarget && testHitPoints.length < bestHitPoints.length;

    const losesAnchor = initialFeat.anchors >= 1 &&
        testFeat.anchors < initialFeat.anchors &&
        bestFeat.anchors >= initialFeat.anchors &&
        testFeat.hitsDealt === 0 &&
        testFeat.pip >= initialFeat.pip;
    const missesAnchor = initialFeat.anchors === 0 &&
        bestFeat.anchors > 0 &&
        testFeat.anchors === 0;

    const totalPip = Math.max(bestFeat.pip || 1, 1);
    const relativePip = dPip / totalPip;

    const dHitOpportunity = initialFeat.hitOpportunity - testFeat.hitOpportunity;

    if (IS_MINOR) {
        if (dHitsDealt > 1) {
            return {
                main: "Minor optimization",
                sub: "Missed attacking opportunity",
                scores: {}
            };
        }
        if (dPip > 0 && dExposed <= 0 && dBlots <= 0) {
            return {
                main: "Minor optimization",
                sub: "Slight pip adjustment",
                scores: {}
            };
        }
        if (dExposed > 0 || dBlots > 0 || dConsol > 0 || dPrimes > 0) {
            return {
                main: "Minor optimization",
                sub: "Slight positional adjustment",
                scores: {}
            };
        }
        return {
            main: "Minor optimization",
            sub: "Equivalent move",
            scores: {}
        };
    }

    const bearoffHasContact = bestFeat.hitsDealt > 0 || testFeat.hitsDealt > 0 ||
        bestFeat.hitOpportunity > 0 || testFeat.hitOpportunity > 0;
    if (gamePhase === "bearoff" && !bearoffHasContact) {
        if (testFeat.checkersOff < bestFeat.checkersOff || dBlots > 0 || dExposed > 0) {
            return {
                main: "Racing inefficiency",
                sub: "Inefficient bearing off",
                scores: {}
            };
        }
        if (dPip > 0) {
            return {
                main: "Racing inefficiency",
                sub: dPip > 6 ? "Significant pip loss" : "Non-optimal pip gain",
                scores: {}
            };
        }
        return {
            main: "Racing inefficiency",
            sub: "Inefficient bearing off",
            scores: {}
        };
    }


    const dHomePoints = bestFeat.homePoints - testFeat.homePoints;
    const structureIsDominant = (dConsol >= 1 || dPrimes >= 1 || dLongestPrime >= 1 || dHomePoints >= 1);

    const isStandardStartingPosition =
        initialFeat.pip === 167 &&
        initialFeat.consolidation === 3 &&
        initialFeat.anchors === 1 &&
        initialFeat.homePoints === 1 &&
        initialFeat.longestPrime === 1 &&
        initialFeat.blots === 0;
    const dConsolVsInit = isStandardStartingPosition ? 0 : (initialFeat.consolidation - testFeat.consolidation);
    const dPrimesVsInit = isStandardStartingPosition ? 0 : (initialFeat.primes - testFeat.primes);
    const dHomePointsVsInit = isStandardStartingPosition ? 0 : (initialFeat.homePoints - testFeat.homePoints);
    const testDestroys = dConsolVsInit > 0 || dPrimesVsInit > 0 || dHomePointsVsInit > 0;

    const scores = {
        attack: dHitsDealt > 0 ? (dHitsDealt * 6) + (IS_BLUNDER ? 5 : 0) : 0,

        safety: structureIsDominant ?
            (dExposed > 0 ? (dExposed * 1.5) : 0) + (dBlots > 0 ? (dBlots * 1) : 0) : (dExposed > 0 ? (dExposed * 3) : 0) + (dBlots > 0 ? (dBlots * 2) : 0),

        structure: (dLongestPrime >= 1 && initialFeat.longestPrime >= 3 ? 5 : 0) +
            (losesAnchor ? 4 : 0) +
            (missesAnchor ? 3 : 0) +
            (dPrimesVsInit > 0 ? dPrimesVsInit * 6 : dPrimes > 0 ? dPrimes * 4 : 0) +
            (dConsolVsInit > 0 ? dConsolVsInit * 5 : dConsol >= 1 ? dConsol * 3 : 0) +
            (dHomePointsVsInit > 0 ? dHomePointsVsInit * 6 : dHomePoints >= 1 ? dHomePoints * 4 : 0) +
            (testFeat.contact > 3 && dPrimes > 0 ? dPrimes * 2 : 0) +
            (losesGoldenPoint ? 4 : 0),

        race: (gamePhase === "race" && relativePip > 0) ? relativePip * 100 : (gamePhase === "middle" && relativePip > 0.05) ? relativePip * 30 : 0,

        timing: (dBack >= 1 && (initialFeat.longestPrime >= 3 || oppLongestPrime >= 3)) ? dBack * 3 : (dBack >= 2 ? dBack * 1.5 : 0)
    };





    let dominant = Object.entries(scores).reduce(
        (max, [key, val]) => val > max.val ? {
            key,
            val
        } : max, {
            key: "passive",
            val: 0.1
        }
    );

    if (dominant.key === "safety" && scores.attack >= scores.safety * 0.6) {
        dominant.key = "attack";
    }

    if (dominant.key === "passive" && testFeat.hitsDealt > 0) {
        if (scores.safety > 0 && testFeat.hitsDealt === 0) dominant.key = "safety";
        else if (scores.structure > 0) dominant.key = "structure";
        else dominant.key = "suboptimal_hit";
    }

    const scoreLabels = {
        attack: "Missed attacking opportunity",
        safety: "Safety error",
        structure: "Structural miss",
        race: "Racing inefficiency",
        timing: "Structural miss"
    };

    const result = (() => {
        switch (dominant.key) {
            case "suboptimal_hit":
                if (incompleteAttack) {
                    return {
                        main: "Missed attacking opportunity",
                        sub: "Suboptimal hit / Incomplete attack"
                    };
                }
                return {
                    main: "Missed attacking opportunity", sub: "Suboptimal hit / Wrong target"
                };

            case "attack":
                if (incompleteAttack) {
                    return {
                        main: "Missed attacking opportunity",
                        sub: "Suboptimal hit / Incomplete attack"
                    };
                }
                return {
                    main: "Missed attacking opportunity",
                        sub: (dHitsDealt > 1 || IS_BLUNDER) ? "Missed obvious hit" : "Missed tactical hit"
                };

            case "safety":
                return {
                    main: "Safety error",
                        sub: dExposed >= 1 ? "Vulnerable to hit" : "Unnecessary blot"
                };

            case "structure":
                const crackedBoardVsDancer = oppOnBar && dHomePointsVsInit > 0;
                if (eqDiff <= -0.40 && dExposed > 0 && !crackedBoardVsDancer) {
                    return {
                        main: "Safety error",
                        sub: "Vulnerable to hit"
                    };
                }
                if (bestFeat.hitsDealt > 0 && testFeat.hitsDealt === 0) {
                    return {
                        main: "Missed attacking opportunity",
                        sub: (dHitsDealt > 1 || IS_BLUNDER) ? "Missed obvious hit" : "Missed tactical hit"
                    };
                }
                if (initialFeat.longestPrime >= 3 &&
                    testFeat.longestPrime < initialFeat.longestPrime &&
                    testFeat.hitsDealt === 0 &&
                    eqDiff <= -0.060) {
                    if (gamePhase === "race") {
                        return {
                            main: "Structural miss",
                            sub: "Loss of structural point"
                        };
                    }
                    return {
                        main: "Structural miss",
                        sub: "Breaks prime"
                    };
                }
                if (dLongestPrime >= 2 && initialFeat.longestPrime >= 2) {
                    return {
                        main: "Structural miss",
                        sub: "Missed prime consolidation"
                    };
                }
                if (losesGoldenPoint && eqDiff <= -0.040 && gamePhase !== "race") {
                    return {
                        main: "Structural miss",
                        sub: "Loss of structural point"
                    };
                }
                if (losesAnchor && !(bestFeat.backCheckers > testFeat.backCheckers)) {
                    return {
                        main: "Structural miss",
                        sub: "Failed escape / Loss of anchor"
                    };
                }
                if (losesAnchor && bestFeat.backCheckers > testFeat.backCheckers) {
                    return {
                        main: "Structural miss",
                        sub: "Missed prime consolidation"
                    };
                }
                if (missesAnchor) {
                    return {
                        main: "Structural miss",
                        sub: "Missed anchor opportunity"
                    };
                }
                if (dPrimes > 0 && testFeat.hitsDealt === 0) {
                    if (dPrimesVsInit > 0 && eqDiff <= -0.060 && gamePhase !== "race") {
                        return {
                            main: "Structural miss",
                            sub: "Loss of structural point"
                        };
                    }
                    return {
                        main: "Structural miss",
                        sub: "Missed prime consolidation"
                    };
                }
                if ((dHomePoints >= 1 || dConsol >= 1) && testFeat.hitsDealt > 0 && bestFeat.hitsDealt === 0) {
                    if ((dConsolVsInit > 0 || dHomePointsVsInit > 0) &&
                        testFeat.consolidation < bestFeat.consolidation &&
                        eqDiff <= -0.060 &&
                        gamePhase !== "race") {
                        return {
                            main: "Structural miss",
                            sub: "Loss of structural point"
                        };
                    }
                    return {
                        main: "Structural miss",
                        sub: "Missed point consolidation"
                    };
                }
                if (dPrimes > 0 && testFeat.hitsDealt > 0) {
                    if (incompleteAttack) {
                        return {
                            main: "Missed attacking opportunity",
                            sub: "Suboptimal hit / Incomplete attack"
                        };
                    }
                    if (bestFeat.hitsDealt === 0) {
                        if (testFeat.longestPrime < initialFeat.longestPrime) {
                            return {
                                main: "Structural miss",
                                sub: "Breaks prime"
                            };
                        }
                        return {
                            main: "Structural miss",
                            sub: "Missed prime consolidation"
                        };
                    }
                    return {
                        main: "Missed attacking opportunity",
                        sub: "Suboptimal hit / Wrong target"
                    };
                }
                if (dHomePoints >= 1 || dConsol >= 1) {
                    if ((dConsolVsInit > 0 || dHomePointsVsInit > 0) &&
                        testFeat.consolidation < bestFeat.consolidation &&
                        eqDiff <= -0.060 &&
                        gamePhase !== "race") {
                        return {
                            main: "Structural miss",
                            sub: "Loss of structural point"
                        };
                    }
                    return {
                        main: "Structural miss",
                        sub: "Missed point consolidation"
                    };
                }
                if (eqDiff <= -0.060 && gamePhase !== "race") {
                    return {
                        main: "Structural miss",
                        sub: "Loss of structural point"
                    };
                }
                return {
                    main: "Structural miss", sub: "Missed point consolidation"
                };

            case "race":
                return {
                    main: "Racing inefficiency",
                        sub: relativePip > 0.10 ? "Significant pip loss" : "Non-optimal pip gain"
                };

            case "timing":
                return {
                    main: "Structural miss", sub: "Loss of timing"
                };

            case "passive":
            default:
                if (bestFeat.hitsDealt > 0 && testFeat.hitsDealt === 0 && dHitsDealt > 0) {
                    return {
                        main: "Missed attacking opportunity",
                        sub: (dHitsDealt > 1 || IS_BLUNDER) ? "Missed obvious hit" : "Missed tactical hit"
                    };
                }
                if (testFeat.hitsDealt > 0 && bestFeat.hitsDealt === 0) {
                    return {
                        main: "Missed attacking opportunity",
                        sub: "Suboptimal hit / Wrong target"
                    };
                }
                if (dBack > 0 && dPrimes === 0 && dExposed === 0 && eqDiff < -0.08 &&
                    initialFeat.backCheckers > 0 &&
                    bestFeat.backCheckers < initialFeat.backCheckers) {
                    return {
                        main: "Passive error",
                        sub: "Loss of containment"
                    };
                }
                if (IS_BLUNDER && dPip > totalPip * 0.08) {
                    return {
                        main: "Passive error",
                        sub: "Major strategic error"
                    };
                }
                if (testDestroys && testFeat.consolidation < bestFeat.consolidation && eqDiff <= -0.060) {
                    return {
                        main: "Structural miss",
                        sub: "Loss of structural point"
                    };
                }
                if (IS_BLUNDER && dConsol >= 1) {
                    return {
                        main: "Structural miss",
                        sub: "Loss of structural point"
                    };
                }
                if ((dPrimesVsInit > 0 || dConsolVsInit > 0) &&
                    testFeat.consolidation < bestFeat.consolidation &&
                    eqDiff <= -0.060) {
                    return {
                        main: "Structural miss",
                        sub: "Loss of structural point"
                    };
                }
                if (dPrimes >= 1 || dConsol >= 2) {
                    return {
                        main: "Structural miss",
                        sub: "Loss of structural point"
                    };
                }
                if (dPip > 0 || dConsol > 0 || dHomePoints > 0) {
                    return {
                        main: "Structural miss",
                        sub: "Missed point consolidation"
                    };
                }
                if (testFeat.backCheckers < initialFeat.backCheckers && eqDiff > -0.200) {
                    return {
                        main: "Structural miss",
                        sub: "Missed point consolidation"
                    };
                }
                if (dConsol < 0 || testFeat.homePoints > bestFeat.homePoints) {
                    return {
                        main: "Structural miss",
                        sub: "Missed point consolidation"
                    };
                }
                if (testFeat.pip < initialFeat.pip && eqDiff > -0.200) {
                    return {
                        main: "Structural miss",
                        sub: "Missed point consolidation"
                    };
                }
                if (eqDiff <= -0.100) {
                    return {
                        main: "Structural miss",
                        sub: "Missed point consolidation"
                    };
                }
                if (IS_BLUNDER) {
                    return {
                        main: "Structural miss",
                        sub: "Loss of structural point"
                    };
                }
                return {
                    main: "Passive error", sub: "Gives up initiative / Overly cautious"
                };
        }
    })();

    result.scores = scores;
    return result;
}

function analyzeHints(copy, hintText, player = "X", userMoveStr = null, matchID = null) {

    const initialState = parseBoard(copy);
    if (!initialState) {
        return [];
    }
    const initialFeat = extractFeatures(initialState, player);

    const regex = /^\s*\d+\.\s+Cubeful\s+\d+-ply\s+\*?\s*(.*?)\s+Eq\.\s*:\s*([+-]?[\d.]+)(?:\s*\(\s*([+-]?[\d.]+)\s*\))?/gm;
    const hints = [];
    let m;
    while ((m = regex.exec(hintText)) !== null) {
        const moves = m[1].trim().split(/\s+/);
        const eqAbs = parseFloat(m[2]);
        const eqDiff = m[3] !== undefined ? parseFloat(m[3]) : 0;
        hints.push({
            moves,
            eqDiff,
            eqAbs
        });
    }
    if (hints.length === 0) return [];

    const bestEq = hints[0].eqAbs || 0;
    const bestState = simulateMoves(initialState, hints[0].moves, player);
    const bestFeat = extractFeatures(bestState, player);
    const gammonRegex = /^\s*1\.\s+Cubeful.*?(?:\r?\n)([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+-\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/m;
    const gm = gammonRegex.exec(hintText);
    const bestGammons = gm ? {
        winG: parseFloat(gm[2]),
        loseG: parseFloat(gm[5])
    } : null;
    const oppPlayer = player === "X" ? "O" : "X";
    const oppOnBar = initialState.bar[oppPlayer] > 0;
    const oppFeat = extractFeatures(initialState, oppPlayer);
    const pipGap = initialFeat.pip - oppFeat.pip;
    const actualPhase = determinePhase(initialState, player, pipGap, bestGammons);

    const scoreLabels = {
        attack: "Missed attacking opportunity",
        safety: "Safety error",
        structure: "Structural miss",
        race: "Racing inefficiency",
        timing: "Structural miss"
    };

    function computeSecondaryLabel(cl, eqDiffValue) {
        const sortedScores = Object.entries(cl.scores || {})
            .filter(([key]) => key !== "passive")
            .sort((a, b) => b[1] - a[1]);

        const primary = sortedScores[0];
        const secondary = sortedScores[1];

        const isSignificant = typeof eqDiffValue === "number" && eqDiffValue <= -0.150;
        const overlapThreshold = isSignificant ? 0.55 : 0.85;

        const hasOverlap = primary && secondary &&
            primary[1] > 0 &&
            secondary[1] >= primary[1] * overlapThreshold &&
            scoreLabels[secondary[0]] !== cl.main;

        return hasOverlap ? scoreLabels[secondary[0]] : null;
    }

    const BEST_MOVE_REASON_MAP = {
        "Breaks prime": "Preserves prime structure",
        "Loss of structural point": "Preserves key structure",
        "Missed prime consolidation": "Builds the prime",
        "Missed point consolidation": "Builds the key point",
        "Missed anchor opportunity": "Secures the anchor",
        "Failed escape / Loss of anchor": "Escapes safely",
        "Vulnerable to hit": "Plays it safe",
        "Unnecessary blot": "Avoids unnecessary risk",
        "Missed obvious hit": "Seizes the attack",
        "Missed tactical hit": "Seizes the attack",
        "Suboptimal hit / Wrong target": "Finds the right target",
        "Suboptimal hit / Incomplete attack": "Completes the attack",
        "Significant pip loss": "Maximizes racing efficiency",
        "Non-optimal pip gain": "Maximizes racing efficiency",
        "Inefficient bearing off": "Optimal bear-off",
        "Loss of containment": "Maintains containment",
        "Loss of timing": "Preserves timing"
    };
    const MAIN_CONSENSUS_THRESHOLD = 0.60;
    const MIN_ALTERNATIVES = 3;
    const TOO_FEW_ALTERNATIVES_REASON = "Too few alternatives to draw a clear lesson from";
    const NO_CONSENSUS_REASON = "No single dominant reason — just the best overall balance";
    const SOLID_CHOICE_REASON = "Solid all-round choice";

    const CONSTRUCTION_LABELS = {
        "Builds the prime": (initialFeat, bestFeat) => bestFeat.longestPrime > initialFeat.longestPrime && bestFeat.longestPrime >= 3,
        "Builds the key point": (initialFeat, bestFeat) => bestFeat.homePoints > initialFeat.homePoints || bestFeat.primes > initialFeat.primes,
        "Secures the anchor": (initialFeat, bestFeat) => bestFeat.anchors > initialFeat.anchors
    };

    const ATTACK_LABELS = {
        "Seizes the attack": (initialFeat, bestFeat) => bestFeat.hitsDealt > 0,
        "Finds the right target": (initialFeat, bestFeat) => bestFeat.hitsDealt > 0,
        "Completes the attack": (initialFeat, bestFeat) => bestFeat.hitsDealt > 0
    };
    const SAFETY_LABELS = {
        "Plays it safe": (initialFeat, bestFeat) =>
            bestFeat.exposedBlots === 0 ||
            (initialFeat.exposedBlots > 0 && bestFeat.exposedBlots < initialFeat.exposedBlots),
        "Avoids unnecessary risk": (initialFeat, bestFeat) =>
            bestFeat.blots <= initialFeat.blots
    };

    const PRESERVATION_LABELS = {
        "Preserves prime structure": (initialFeat, bestFeat) =>
            initialFeat.longestPrime >= 3 && bestFeat.longestPrime >= initialFeat.longestPrime &&
            bestFeat.exposedBlots <= initialFeat.exposedBlots,
        "Preserves key structure": (initialFeat, bestFeat) =>
            (initialFeat.consolidation >= 2 || initialFeat.homePoints >= 2 || initialFeat.goldenPointHeld) &&
            bestFeat.consolidation >= initialFeat.consolidation &&
            bestFeat.homePoints >= initialFeat.homePoints &&
            (!initialFeat.goldenPointHeld || bestFeat.goldenPointHeld) &&
            bestFeat.exposedBlots <= initialFeat.exposedBlots,
        "Maintains containment": (initialFeat, bestFeat) =>
            (bestFeat.backCheckers <= initialFeat.backCheckers || initialFeat.longestPrime >= 3) &&
            bestFeat.exposedBlots <= initialFeat.exposedBlots,
        "Preserves timing": (initialFeat, bestFeat) =>
            bestFeat.exposedBlots <= initialFeat.exposedBlots
    };

    function computeSalientFacts(initFeat, bFeat) {
        const facts = [];
        if (!initFeat.goldenPointHeld && bFeat.goldenPointHeld) {
            facts.push(["Builds the key point", 9.2]);
        }
        if (bFeat.longestPrime > initFeat.longestPrime && bFeat.longestPrime >= 3) {
            const primeDelta = bFeat.longestPrime - initFeat.longestPrime;
            facts.push(["Builds the prime", 8 + bFeat.longestPrime + primeDelta]);
        }
        if (bFeat.hitsDealt > (initFeat.hitsDealt || 0)) {
            facts.push(["Seizes the attack", 9.5 + bFeat.hitsDealt]);
        }
        if (bFeat.anchors > initFeat.anchors) {
            facts.push(["Secures the anchor", 9]);
        }
        const dExposed = initFeat.exposedBlots - bFeat.exposedBlots;
        if (dExposed >= 1 && initFeat.exposedBlots > 0 && bFeat.exposedBlots <= 1) {
            facts.push(["Plays it safe", 6 + dExposed]);
        }

        if (facts.length === 0) return {
            primary: null,
            secondary: null
        };
        facts.sort((a, b) => b[1] - a[1]);
        let secondary = (facts.length > 1 && facts[1][0] !== facts[0][0]) ? facts[1][0] : null;

        const isConstructionPrimary = facts[0][0] === "Builds the prime" || facts[0][0] === "Builds the key point";
        if (isConstructionPrimary && bFeat.exposedBlots >= 2 && !secondary) {}
        return {
            primary: facts[0][0],
            secondary
        };
    }

    function applyRiskDisclosure(result, initFeat, bFeat) {
        if (bFeat.exposedBlots >= 2 && bFeat.exposedBlots > initFeat.exposedBlots) {
            return {
                primary: result.primary,
                secondary: null
            };
        }
        if ((result.primary === "Builds the prime" || result.primary === "Builds the key point") &&
            (initFeat.consolidation - bFeat.consolidation) >= 2) {
            return {
                primary: result.primary,
                secondary: null
            };
        }
        return result;
    }

    function deduceBestMoveReason(altClassifications, initFeat, bFeat) {
        const positiveFact = computeSalientFacts(initFeat, bFeat);
        if (positiveFact.primary) return applyRiskDisclosure(positiveFact, initFeat, bFeat);

        const valid = altClassifications.filter(cl => cl && cl.main && cl.main !== "Best move");
        if (valid.length < MIN_ALTERNATIVES) {
            return applyRiskDisclosure({
                primary: TOO_FEW_ALTERNATIVES_REASON,
                secondary: null
            }, initFeat, bFeat);
        }

        const mainCounts = {};
        valid.forEach(cl => {
            mainCounts[cl.main] = (mainCounts[cl.main] || 0) + 1;
        });
        const sortedMain = Object.entries(mainCounts).sort((a, b) => b[1] - a[1]);
        const [dominantMain, dominantMainCount] = sortedMain[0];
        if (dominantMainCount / valid.length < MAIN_CONSENSUS_THRESHOLD) {
            return applyRiskDisclosure({
                primary: NO_CONSENSUS_REASON,
                secondary: null
            }, initFeat, bFeat);
        }

        const subsInMain = valid.filter(cl => cl.main === dominantMain).map(cl => cl.sub);
        const subCounts = {};
        subsInMain.forEach(s => {
            subCounts[s] = (subCounts[s] || 0) + 1;
        });
        const dominantSub = Object.entries(subCounts).sort((a, b) => b[1] - a[1])[0][0];

        const reason = BEST_MOVE_REASON_MAP[dominantSub] || NO_CONSENSUS_REASON;

        const checkFn = CONSTRUCTION_LABELS[reason] || PRESERVATION_LABELS[reason] || ATTACK_LABELS[reason] || SAFETY_LABELS[reason];
        if (checkFn && !checkFn(initFeat, bFeat)) {
            return applyRiskDisclosure({
                primary: SOLID_CHOICE_REASON,
                secondary: null
            }, initFeat, bFeat);
        }

        return applyRiskDisclosure({
            primary: reason,
            secondary: null
        }, initFeat, bFeat);
    }

    const altClassifications = [];
    const results = hints.map((h, i) => {
        if (i === 0) return null;

        const testState = simulateMoves(initialState, h.moves, player);
        const testFeat = extractFeatures(testState, player);
        const cl = classifyMove(initialFeat, bestFeat, testFeat, h.eqDiff, actualPhase, bestEq, oppOnBar, oppFeat.longestPrime);
        altClassifications.push(cl);

        const secondaryLabel = computeSecondaryLabel(cl, h.eqDiff);

        return {
            hintIndex: i + 1,
            main: cl.main,
            sub: cl.sub,
            eq: h.eqDiff,
            secondaryLabel
        };
    });
    const bestReason = deduceBestMoveReason(altClassifications, initialFeat, bestFeat);
    results[0] = {
        hintIndex: 1,
        main: "Best move",
        sub: bestReason.primary,
        eq: 0,
        secondaryLabel: bestReason.secondary
    };

    if (userMoveStr) {
        const cleanUser = userMoveStr.trim().split(/\s+/);
        const exists = hints.find(h => h.moves.join(" ") === cleanUser.join(" "));
        if (!exists) {
            const eqLoss = (typeof window.lastEqLoss === 'number' && isFinite(window.lastEqLoss)) ?
                window.lastEqLoss : 0;

            const userState = simulateMoves(initialState, cleanUser, player);
            const userFeat = extractFeatures(userState, player);
            const cl = classifyMove(initialFeat, bestFeat, userFeat, eqLoss, actualPhase, bestEq, oppOnBar, oppFeat.longestPrime);

            const secondaryLabel = computeSecondaryLabel(cl, eqLoss);

            results.push({
                hintIndex: "other",
                main: cl.main,
                sub: cl.sub,
                eq: "N/A (Unlisted)",
                secondaryLabel
            });
        }
    }

    return results;
}


// **********************
// Classification Cube
// **********************
function classifyCubeMove(action, equityLoss, what, matchLength) {
    if (typeof equityLoss !== 'number' || !isFinite(equityLoss)) {
        equityLoss = 0;
    }

    const IS_MINOR = equityLoss >= -0.030;
    const IS_SEVERE = equityLoss <= -0.050;
    const isMatchPlay = (matchLength > 0);
    const isDND = (what === "double/no double");
    const isTP = (what === "take/pass");

    const IS_BLUNDER = isMatchPlay ? equityLoss <= -0.150 : equityLoss <= -0.100;

    const isCrawford = window.isCrawford || false;
    if (isCrawford && isDND && action === "double") {
        return {
            main: "Match score error",
            sub: "Crawford rule misapplication"
        };
    }

    const extractCubeEq = (output, label) => {
        if (!output) return null;
        const lines = output.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (/^[1-3]\./.test(trimmed) && trimmed.includes(label)) {
                const after = trimmed.split(label)[1] || "";
                const m = after.match(/([+-]\d+\.\d{3})/);
                if (m) return parseFloat(m[1]);
            }
        }
        return null;
    };

    let myAwayEarly = 99,
        gnuAwayEarly = 99;
    const isMatchPlayEarly = (matchLength > 0);
    if (isMatchPlayEarly) {
        const gnuScoreE = (typeof window.gnubgScore === 'number') ? window.gnubgScore : 0;
        const myScoreE = (typeof window.somebodyScore === 'number') ? window.somebodyScore : 0;
        myAwayEarly = matchLength - myScoreE;
        gnuAwayEarly = matchLength - gnuScoreE;
    }
    const isMatchScoreCase = isDND && isMatchPlayEarly && (
        (myAwayEarly === 1 && action === "double") ||
        (gnuAwayEarly === 1 && myAwayEarly > 1 && action === "nodouble") ||
        (myAwayEarly === 2 && action === "double")
    );

    if (!isMatchScoreCase && isDND && action === "nodouble" && !(window.lastCubeHintOutput && window.lastCubeHintOutput.includes("Too good"))) {
        const dpEqEarly = extractCubeEq(window.lastCubeHintOutput, "Double, pass");
        const ndEqEarly = extractCubeEq(window.lastCubeHintOutput, "No double");
        if (dpEqEarly !== null && ndEqEarly !== null && (dpEqEarly - ndEqEarly) >= 0.040) {
            return {
                main: "Double window error",
                sub: "Missed double / Loss of market"
            };
        }
    }

    if (!isMatchScoreCase && isDND && action === "double" && !(window.lastCubeHintOutput && window.lastCubeHintOutput.includes("Too good"))) {
        const dpEqEarly2 = extractCubeEq(window.lastCubeHintOutput, "Double, pass");
        const ndEqEarly2 = extractCubeEq(window.lastCubeHintOutput, "No double");
        if (dpEqEarly2 !== null && ndEqEarly2 !== null && (dpEqEarly2 - ndEqEarly2) >= 0.040) {
            return {
                main: "Double window error",
                sub: "Premature double"
            };
        }
    }

    const properActionIsDouble = window.lastCubeHintOutput &&
        /Proper cube action:\s*Double/i.test(window.lastCubeHintOutput);
    const bypassMinorForNoDouble = isDND && action === "nodouble" && properActionIsDouble &&
        !isMatchScoreCase &&
        !(window.lastCubeHintOutput && window.lastCubeHintOutput.includes("Too good"));

    const isTooGoodHint = window.lastCubeHintOutput && window.lastCubeHintOutput.includes("Too good");
    const bypassMinorForTooGoodDouble = isDND && action === "double" && isTooGoodHint && !isMatchScoreCase;

    if (IS_MINOR && !isMatchScoreCase && !bypassMinorForNoDouble && !bypassMinorForTooGoodDouble && !isTP) {
        if (Math.abs(equityLoss) <= 0.010) {
            return {
                main: "Minor cube optimization",
                sub: "Borderline decision"
            };
        }
        return {
            main: "Minor cube optimization",
            sub: "Slight timing issue"
        };
    }

    let myAway = 99,
        gnuAway = 99;
    if (isMatchPlay) {
        const gnuScore = (typeof window.gnubgScore === 'number') ? window.gnubgScore : 0;
        const myScore = (typeof window.somebodyScore === 'number') ? window.somebodyScore : 0;
        myAway = matchLength - myScore;
        gnuAway = matchLength - gnuScore;
    }

    if (isDND) {
        if (isMatchPlay) {
            if (myAway === 1 && action === "double") {
                return {
                    main: "Match score error",
                    sub: "Dead Cube misread"
                };
            }
            if (gnuAway === 1 && myAway > 1 && action === "nodouble") {
                return {
                    main: "Match score error",
                    sub: "Post-Crawford missed mandatory double"
                };
            }
            if (myAway === 2 && action === "double") {
                return {
                    main: "Match score error",
                    sub: "Gammon-Go tactical misread"
                };
            }
        }

        if (action === "double") {
            if (window.lastCubeHintOutput && window.lastCubeHintOutput.includes("Too good")) {
                return {
                    main: "Double window error",
                    sub: "Doubled into too good position"
                };
            }
            return {
                main: "Double window error",
                sub: "Premature double"
            };

        } else if (action === "nodouble") {
            if (window.lastCubeHintOutput && window.lastCubeHintOutput.includes("Too good")) {
                return {
                    main: "Double window error",
                    sub: "Missed too good"
                };
            }
            const extractEq = (output, label) => {
                if (!output) return null;
                const lines = output.split('\n');
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (/^[1-3]\./.test(trimmed) && trimmed.includes(label)) {
                        const after = trimmed.split(label)[1] || "";
                        const m = after.match(/([+-]\d+\.\d{3})/);
                        if (m) return parseFloat(m[1]);
                    }
                }
                return null;
            };
            const dpEq = extractEq(window.lastCubeHintOutput, "Double, pass");
            const ndEq = extractEq(window.lastCubeHintOutput, "No double");
            const marketGap = (dpEq !== null && ndEq !== null) ? (dpEq - ndEq) : null;

            if (marketGap !== null) {
                if (marketGap >= 0.040) {
                    return {
                        main: "Double window error",
                        sub: "Missed double / Loss of market"
                    };
                }
                return {
                    main: "Double window error",
                    sub: "Late double"
                };
            }
            if (equityLoss > -0.080) {
                return {
                    main: "Double window error",
                    sub: "Late double"
                };
            }
            return {
                main: "Double window error",
                sub: "Missed double / Loss of market"
            };
        }
    }

    if (isTP) {
        if (isMatchPlay) {
            if (gnuAway === 2 && action === "take") {
                return {
                    main: "Match score error",
                    sub: "Gammon-Save defensive misread"
                };
            }
            if (myAway === 1 || gnuAway === 1) {
                return {
                    main: "Match score error",
                    sub: "Wrong match point take/pass adjustment"
                };
            }
        }

        const extractGammonProb = (output) => {
            if (!output) return 0;
            const match = output.match(/(\d+\.\d+)\s+(\d+\.\d+)\s+\d+\.\d+\s+-/);
            return match ? parseFloat(match[2]) : 0;
        };

        if (action === "take") {
            const gammonProb = extractGammonProb(window.lastCubeHintOutput);
            if (gammonProb > 0.25) {
                return {
                    main: "Take/Pass error",
                    sub: "Wrong gammon evaluation"
                };
            }
            return {
                main: "Take/Pass error",
                sub: "Too bold take"
            };
        } else {
            const gammonProb = extractGammonProb(window.lastCubeHintOutput);
            if (gammonProb > 0.20) {
                return {
                    main: "Take/Pass error",
                    sub: "Gammon fear"
                };
            }
            return {
                main: "Take/Pass error",
                sub: "Too cautious pass"
            };
        }
    }

    if (IS_BLUNDER) {
        return {
            main: "Evaluation error",
            sub: "Wrong volatility read"
        };
    }
    return {
        main: "Evaluation error",
        sub: "Position overestimated"
    };
}

const CUBE_REASON_MAP = {
    "Premature double": "Waits for the right moment",
    "Missed double / Loss of market": "Seizes the market window",
    "Late double": "Doubles at the right time",
    "Missed too good": "Doubles before it's too good",
    "Doubled into too good position": "Holds the cube to play for more",
    "Dead Cube misread": "Reads the match score correctly",
    "Post-Crawford missed mandatory double": "Applies the post-Crawford rule correctly",
    "Crawford rule misapplication": "Respects the Crawford rule",
    "Gammon-Go tactical misread": "Reads the gammon-go situation correctly",
    "Gammon-Save defensive misread": "Plays the gammon-save correctly",
    "Wrong match point take/pass adjustment": "Adjusts correctly for the match score",
    "Too bold take": "Takes only when justified",
    "Too cautious pass": "Takes the calculated risk",
    "Gammon fear": "Doesn't overweight gammon risk",
    "Wrong gammon evaluation": "Evaluates gammon chances correctly"
};
const CUBE_NO_REASON = "No clear-cut reason — just the soundest decision";

function deduceBestCubeReason(action, what, matchLength, hintOutput, gnubgScoreParam, somebodyScoreParam) {
    if (!hintOutput) return CUBE_NO_REASON;

    const extractEq = (output, label) => {
        const lines = output.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (/^[1-3]\./.test(trimmed) && trimmed.includes(label)) {
                const after = trimmed.split(label)[1] || "";
                const m = after.match(/([+-]\d+\.\d{3})/);
                if (m) return parseFloat(m[1]);
            }
        }
        return null;
    };

    let opposedAction, opposedEqLoss;
    if (what === "double/no double") {
        opposedAction = (action === "double") ? "nodouble" : "double";
        const lines = hintOutput.split('\n').filter(l => /^[1-3]\./.test(l.trim()));
        const bestLine = lines[0] || "";
        const bestEqMatch = bestLine.match(/([+-]\d+\.\d{3})/);
        const bestEq = bestEqMatch ? parseFloat(bestEqMatch[1]) : null;
        const opposedLabelReal = (action === "double") ? "No double" : "Double, take";
        const opposedEq = extractEq(hintOutput, opposedLabelReal);
        opposedEqLoss = (bestEq !== null && opposedEq !== null) ? (opposedEq - bestEq) : null;
    } else if (what === "take/pass") {
        opposedAction = (action === "take") ? "pass" : "take";
        const takeLine = hintOutput.split('\n').find(l => l.includes("Double, take")) || "";
        const takeMatch = takeLine.match(/[+-]\d\.\d{3}/);
        const userTakeEq = takeMatch ? parseFloat(takeMatch[0]) * -1 : null;
        const userPassEq = -1.000;
        if (userTakeEq === null) {
            opposedEqLoss = null;
        } else if (opposedAction === "take") {
            opposedEqLoss = (userTakeEq >= userPassEq) ? 0 : (userTakeEq - userPassEq);
        } else {
            opposedEqLoss = (userPassEq >= userTakeEq) ? 0 : (userPassEq - userTakeEq);
        }
    } else {
        return CUBE_NO_REASON;
    }

    if (opposedEqLoss === null || !isFinite(opposedEqLoss)) return CUBE_NO_REASON;

    const previousHintOutput = window.lastCubeHintOutput;
    const previousGnubgScore = window.gnubgScore;
    const previousSomebodyScore = window.somebodyScore;
    window.lastCubeHintOutput = hintOutput;
    if (typeof gnubgScoreParam === 'number') window.gnubgScore = gnubgScoreParam;
    if (typeof somebodyScoreParam === 'number') window.somebodyScore = somebodyScoreParam;
    const opposedClass = classifyCubeMove(opposedAction, opposedEqLoss, what, matchLength);
    window.lastCubeHintOutput = previousHintOutput;
    window.gnubgScore = previousGnubgScore;
    window.somebodyScore = previousSomebodyScore;

    if (!opposedClass || opposedClass.main === "Minor cube optimization" || opposedClass.main === "Evaluation error") {
        return CUBE_NO_REASON;
    }

    return CUBE_REASON_MAP[opposedClass.sub] || CUBE_NO_REASON;
}

// *************
// Submit Cube
// *************
function handleCubeClick(event) {
    const btn = event.currentTarget;
    const result = btn.dataset.cubeEquity;
    const action = btn.dataset.key;
    const cube_anwserSpan = document.getElementById("cube_anwser");
    const b1 = document.getElementById('btncube1');
    const b2 = document.getElementById('btncube2');
    btn.classList.add('selected');
    if (b1) b1.disabled = true;
    if (b2) b2.disabled = true;
    const lossValue = (result === "0") ? 0 : CubeEquityLost;
    window.lastCubeClassification = null;
    if (result !== "0") {
        try {
            const cubeClass = classifyCubeMove(action, CubeEquityLost, what, window.currentMatchLength);
            if (cubeClass) {
                window.lastCubeClassification = {
                    main: cubeClass.main,
                    sub: cubeClass.sub
                };
            }
        } catch (e) {
            window.lastCubeClassification = null;
        }
    }
    if (customplay === 0) {
        updateStats(action, null, lossValue, true);
    }
    if (dailyCheckInActive && typeof lossValue === 'number' && !isNaN(lossValue)) {
        dailyCheckInEquitySum += lossValue;
        dailyCheckInCollected++;
        dailyCheckInIndex++;
        dailyCheckInRemaining--;
        updateDailyCheckInCounter();
        onDailyPuzzleSubmitted();
    }
    const playedPositionIdForReplayCheck = window.positionID;
    if (currentReplayData && currentReplayData.isCube && playedPositionIdForReplayCheck && playedPositionIdForReplayCheck.trim() === currentReplayData.posId.trim()) {
        const isStillBlunder = (lossValue <= blunderThreshold);
        let stats;
        try {
            stats = JSON.parse(localStorage.getItem(STATS_KEY)) || getInitialStats();
        } catch (e) {
            stats = getInitialStats();
        }
        stats.cubeBlunderLogs = stats.cubeBlunderLogs.filter(log => {
            return !log.includes(currentReplayData.posId.trim());
        });
        window.positionMatch = currentReplayData.matchId;
        window.positionID = currentReplayData.posId;
        if (isStillBlunder) {
            try {
                localStorage.setItem(STATS_KEY, JSON.stringify(stats));
            } catch (e) {}
            IsItCube = 1;
            updateBlunders(currentReplayData.tries + 1);
            mbtAlert(AlertRetryAgain, 0);
        } else {
            try {
                localStorage.setItem(STATS_KEY, JSON.stringify(stats));
            } catch (e) {}
            mbtAlert(AlertNoRetry, 0);
        }
        currentReplayData = null;
        displayBlunders();
        updateBlunderBadge();
        if (navContext && navContext.source === 'blunder') {
            navContext.rank -= 1;
            updateNavArrows();
        }
    }
    if (result === "0") {
        if (showclassboard) {
            const wordingMapCubeSub = {
                "Borderline decision": AnalCubeSub1,
                "Slight timing issue": AnalCubeSub2,
                "Dead Cube misread": AnalCubeSub3,
                "Post-Crawford missed mandatory double": AnalCubeSub4,
                "Gammon-Go tactical misread": AnalCubeSub5,
                "Gammon-Save defensive misread": AnalCubeSub6,
                "Wrong match point take/pass adjustment": AnalCubeSub7,
                "Missed too good": AnalCubeSub8,
                "Premature double": AnalCubeSub9,
                "Late double": AnalCubeSub10,
                "Missed double / Loss of market": AnalCubeSub11,
                "Wrong gammon evaluation": AnalCubeSub12,
                "Too bold take": AnalCubeSub13,
                "Gammon fear": AnalCubeSub14,
                "Too cautious pass": AnalCubeSub15,
                "Doubled into too good position": AnalCubeSub16,
                "Crawford rule misapplication": AnalCubeSub17,
                "Waits for the right moment": AnalCubeSub18,
                "Seizes the market window": AnalCubeSub19,
                "Doubles at the right time": AnalCubeSub20,
                "Doubles before it's too good": AnalCubeSub21,
                "Holds the cube to play for more": AnalCubeSub22,
                "Reads the match score correctly": AnalCubeSub23,
                "Applies the post-Crawford rule correctly": AnalCubeSub24,
                "Respects the Crawford rule": AnalCubeSub25,
                "Reads the gammon-go situation correctly": AnalCubeSub26,
                "Plays the gammon-save correctly": AnalCubeSub27,
                "Adjusts correctly for the match score": AnalCubeSub28,
                "Takes only when justified": AnalCubeSub29,
                "Takes the calculated risk": AnalCubeSub30,
                "Doesn't overweight gammon risk": AnalCubeSub31,
                "Evaluates gammon chances correctly": AnalCubeSub32,
                "No clear-cut reason — just the soundest decision": AnalCubeSub33
            };
            let bestReason = "";
            try {
                bestReason = deduceBestCubeReason(action, what, window.currentMatchLength, window.lastCubeHintOutput, window.gnubgScore, window.somebodyScore);
            } catch (e) {
                bestReason = "";
            }
            const reasonLabel = wordingMapCubeSub[bestReason] || bestReason;
            cube_anwserSpan.innerHTML = TextTurnCubeCorrect +
                (reasonLabel ? "<br/><span style=\"font-size:0.85em;opacity:0.75;\">" + reasonLabel + "</span>" : "");
        } else {
            cube_anwserSpan.innerHTML = TextTurnCubeCorrect;
        }
    } else {
        try {
            const cubeClass = classifyCubeMove(action, CubeEquityLost, what, window.currentMatchLength);
            if (cubeClass) {
                const wordingMapCubeMain = {
                    "Minor cube optimization": AnalCubeCat1,
                    "Double window error": AnalCubeCat2,
                    "Take/Pass error": AnalCubeCat3,
                    "Evaluation error": AnalCubeCat4,
                    "Match score error": AnalCubeCat5
                };
                const wordingMapCubeSub = {
                    "Borderline decision": AnalCubeSub1,
                    "Slight timing issue": AnalCubeSub2,
                    "Dead Cube misread": AnalCubeSub3,
                    "Post-Crawford missed mandatory double": AnalCubeSub4,
                    "Gammon-Go tactical misread": AnalCubeSub5,
                    "Gammon-Save defensive misread": AnalCubeSub6,
                    "Wrong match point take/pass adjustment": AnalCubeSub7,
                    "Missed too good": AnalCubeSub8,
                    "Premature double": AnalCubeSub9,
                    "Late double": AnalCubeSub10,
                    "Missed double / Loss of market": AnalCubeSub11,
                    "Wrong gammon evaluation": AnalCubeSub12,
                    "Too bold take": AnalCubeSub13,
                    "Gammon fear": AnalCubeSub14,
                    "Too cautious pass": AnalCubeSub15,
                    "Doubled into too good position": AnalCubeSub16,
                    "Crawford rule misapplication": AnalCubeSub17,
                    "Waits for the right moment": AnalCubeSub18,
                    "Seizes the market window": AnalCubeSub19,
                    "Doubles at the right time": AnalCubeSub20,
                    "Doubles before it's too good": AnalCubeSub21,
                    "Holds the cube to play for more": AnalCubeSub22,
                    "Reads the match score correctly": AnalCubeSub23,
                    "Applies the post-Crawford rule correctly": AnalCubeSub24,
                    "Respects the Crawford rule": AnalCubeSub25,
                    "Reads the gammon-go situation correctly": AnalCubeSub26,
                    "Plays the gammon-save correctly": AnalCubeSub27,
                    "Adjusts correctly for the match score": AnalCubeSub28,
                    "Takes only when justified": AnalCubeSub29,
                    "Takes the calculated risk": AnalCubeSub30,
                    "Doesn't overweight gammon risk": AnalCubeSub31,
                    "Evaluates gammon chances correctly": AnalCubeSub32,
                    "No clear-cut reason — just the soundest decision": AnalCubeSub33
                };
                if (showclassboard) {
                    const mainLabel = wordingMapCubeMain[cubeClass.main] || cubeClass.main;
                    const subLabel = wordingMapCubeSub[cubeClass.sub] || cubeClass.sub;
                    cube_anwserSpan.innerHTML = TextTurnCubeFalse + " (" + CubeEquityLost.toFixed(3) + ")" +
                        "<br/><span style=\"font-size:0.85em;opacity:0.75;\">" +
                        mainLabel +
                        (subLabel ? " - " + subLabel : "") +
                        "</span>";
                } else {
                    cube_anwserSpan.innerHTML = TextTurnCubeFalse + " (" + CubeEquityLost.toFixed(3) + ")";
                }
            } else {
                cube_anwserSpan.innerHTML = TextTurnCubeFalse + " (" + CubeEquityLost.toFixed(3) + ")";
            }
        } catch (e) {
            window.lastCubeClassification = null;
            cube_anwserSpan.innerHTML = TextTurnCubeFalse + " (" + CubeEquityLost.toFixed(3) + ")";
        }
    }
    document.getElementById('hintslistcube').disabled = false;
    updateOverallRating();
}
const btn1 = document.getElementById('btncube1');
const btn2 = document.getElementById('btncube2');
if (btn1) btn1.onclick = handleCubeClick;
if (btn2) btn2.onclick = handleCubeClick;


// #############
// ### BLUNDERS ###
// #############


let blunderThreshold = -0.08;
const BLUNDER_THRESHOLD_KEY = 'backgammonBlunderThreshold';
const BLUNDER_THRESHOLD_MAP = {
    't03': -0.03,
    't055': -0.055,
    't08': -0.08
};
const BLUNDER_THRESHOLD_MAP_REVERSE = {
    '-0.03': 't03',
    '-0.055': 't055',
    '-0.08': 't08'
};

function setBlunderThresholdButtonsDisabled(key) {
    const buttons = document.querySelectorAll('[data-blunderthreshold-button]');
    buttons.forEach(btn => {
        btn.disabled = btn.dataset.blunderthreshold === key;
    });
}

function setBlunderThreshold(event) {
    const clickedBtn = event.target;
    const selectedKey = clickedBtn.dataset.blunderthreshold;
    if (!(selectedKey in BLUNDER_THRESHOLD_MAP)) return;
    blunderThreshold = BLUNDER_THRESHOLD_MAP[selectedKey];
    setBlunderThresholdButtonsDisabled(selectedKey);
    try {
        localStorage.setItem(BLUNDER_THRESHOLD_KEY, selectedKey);
    } catch (e) {}
}

function applySavedBlunderThreshold() {
    let savedKey;
    try {
        savedKey = localStorage.getItem(BLUNDER_THRESHOLD_KEY) || 't08';
    } catch (e) {
        savedKey = 't08';
    }
    if (!(savedKey in BLUNDER_THRESHOLD_MAP)) savedKey = 't08';
    blunderThreshold = BLUNDER_THRESHOLD_MAP[savedKey];
    setBlunderThresholdButtonsDisabled(savedKey);
}
applySavedBlunderThreshold();

function updateBlunders(retryCount = 0) {
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    let now = new Date();
    let TimeBlunder = new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).format(now).replace(/[\s,]+/, ' - ').replace(':', 'h');
    if (IsItCube === 0) {
        if (!stats.checkerBlunderLogs) stats.checkerBlunderLogs = [];
        if (stats.checkerBlunderLogs.length < 100) {
            let PosIdBlunder = window.positionID || "N/A";
            let Dice1Blunder = typeof finalDice1 !== 'undefined' ? finalDice1 : "?";
            let Dice2Blunder = typeof finalDice2 !== 'undefined' ? finalDice2 : "?";
            let typeGame;
            if (currentReplayData) {
                typeGame = currentReplayData.type;
            } else {
                typeGame = (typeof gameSettings !== 'undefined' && gameSettings.type) ? gameSettings.type : "N/A";
            }
            const errMain = (window.lastErrorClassification && window.lastErrorClassification.main);
            let MatchIdBlunder = window.positionMatch || "";
            let logEntry = `${PosIdBlunder} / ${Dice1Blunder}${Dice2Blunder} / ${typeGame} / ${retryCount} / ${TimeBlunder} / ${MatchIdBlunder}`;
            stats.checkerBlunderLogs.push(logEntry);
        }
    } else if (IsItCube === 1) {
        if (!stats.cubeBlunderLogs) stats.cubeBlunderLogs = [];
        if (stats.cubeBlunderLogs.length < 100) {
            let PosIdBlunder, MatchIdBlunder, WhatBlunder, gnuScore, myScore, matchLen;
            if (currentReplayData && currentReplayData.isCube) {
                PosIdBlunder = currentReplayData.posId;
                MatchIdBlunder = currentReplayData.matchId;
                WhatBlunder = currentReplayData.what;
                gnuScore = currentReplayData.gnuScore;
                myScore = currentReplayData.myScore;
                matchLen = currentReplayData.matchLen;
            } else {
                PosIdBlunder = window.positionID || "N/A";
                MatchIdBlunder = window.positionMatch || "N/A";
                WhatBlunder = typeof what !== 'undefined' ? what : "Action";
                gnuScore = window.gnubgScore !== undefined ? window.gnubgScore : opponentPlayerScore;
                myScore = window.somebodyScore !== undefined ? window.somebodyScore : currentPlayerScore;
                matchLen = window.currentMatchLength !== undefined ? window.currentMatchLength : limitLength;
            }
            let logEntry = `${PosIdBlunder} / ${MatchIdBlunder} / ${WhatBlunder} / ${retryCount} / ${gnuScore} / ${myScore} / ${matchLen} / ${TimeBlunder}`;
            stats.cubeBlunderLogs.push(logEntry);
        }
    }
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
}

function displayBlunders() {
    const blundersCP = document.getElementById("blundersCP");
    const blundersCube = document.getElementById("blundersCube");
    if (!blundersCP && !blundersCube) return;
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    const now = new Date();
    const delayMs = 10 * 24 * 60 * 60 * 1000;
    const getPlayContent = (dateStr, btnCallback, btnData) => {
        const [datePart, timePart] = dateStr.split(" - ");
        const [day, month, year] = datePart.split("/");
        const [hour, minute] = timePart.replace('h', ':').split(":");
        const blunderDate = new Date(year, month - 1, day, hour, minute, 0);
        const diffMs = now - blunderDate;
        if (diffMs >= delayMs) {
            return `<button onclick="${btnCallback}(this)" ${btnData} style="display:inline">${TextRetryBlun}</button>`;
        } else {
            const remainingMs = delayMs - diffMs;
            const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
            let numberofday = TextWaitBlunA;
            if (remainingDays === 1) {
                numberofday = TextWaitBlunC;
            }
            return `<span style="font-style: italic;">${TextWaitBlunB} ${remainingDays} ${numberofday}</span>`;
        }
    };

    if (blundersCP) {
        let htmlCP = ``;
        const highCheck = stats.checkerStreakHigh || 0;
        const currentCheck = stats.checkerStreakCurrent || 0;
        htmlCP += `<p>${TextSerie}<strong>${currentCheck}</strong> | ${TextRecord}<strong>${highCheck}</strong></p>`;
        if (!stats.checkerBlunderLogs || stats.checkerBlunderLogs.length === 0) {
            htmlCP += "<p>" + TextNoBlun + "</p>";
        } else {
            htmlCP += "<table><tbody>";

            stats.checkerBlunderLogs.forEach((log, i) => {
                const parts = log.split(" / ");
                if (parts.length >= 5) {
                    const actionCell = getPlayContent(parts[4], 'playBlunderCP', `data-pos="${parts[0]}" data-dice="${parts[1]}" data-type="${parts[2]}" data-try="${parts[3]}" data-blunder-idx="${i}"`);
                    const storedLang = localStorage.getItem('langPref');
                    if (storedLang && ['fr'].includes(storedLang.toLowerCase())) {
                        parts[4] = parts[4].slice(0, 10);
                    } else if (storedLang && ['de', 'tr'].includes(storedLang.toLowerCase())) {
                        parts[4] = parts[4].replace(/\//g, '.').replace(/(\d+)h(\d+)/, '$1:$2').slice(0, 10);
                    } else if (storedLang && ['es'].includes(storedLang.toLowerCase())) {
                        parts[4] = parts[4].replace(/(\d+)h(\d+)/, '$1:$2').replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$2/$1/$3').slice(0, 10);
                    } else {
                        parts[4] = parts[4].replace(/(\d+)h(\d+)/, '$1:$2').replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$2/$1/$3').slice(0, 10);
                    }
                    if (parts[2] === "opening") {
                        parts[2] = TypeOpen;
                    } else if (parts[2] === "middle") {
                        parts[2] = TypeMid;
                    } else if (parts[2] === "bearoff") {
                        parts[2] = TypeEnd;
                    }
                    htmlCP += `<tr style="height:38px">
					<td style="text-decoration:underline dotted;" onclick="showPositionPreview('${parts[5] ? `${parts[0]}:${parts[5]}` : `${parts[0]}`}', '${TextDice} ${parts[1]}', undefined, this)">
					${parts[4]}
					</td>
					<td>${parts[2]}</td>
					<td>${parts[3]}</td>
					<td style="border:none">${actionCell}</td>
					</tr>`;
                }
            });
            htmlCP += "</tbody></table><button class=\"clear\" onclick=\"clearBlundersList('cp')\">" + AlertClearBlun + "</button>";
        }
        blundersCP.innerHTML = htmlCP;
    }

    if (blundersCube) {
        let htmlCube = ``;
        const highCube = stats.cubeStreakHigh || 0;
        const currentCube = stats.cubeStreakCurrent || 0;
        htmlCube += `<p>${TextSerie}<strong>${currentCube}</strong> | ${TextRecord}<strong>${highCube}</strong></p>`;
        if (!stats.cubeBlunderLogs || stats.cubeBlunderLogs.length === 0) {
            htmlCube += "<p>" + TextNoBlun + "</p>";
        } else {
            htmlCube += "<table><tbody>";

            stats.cubeBlunderLogs.forEach((log, i) => {
                const parts = log.split(" / ");
                if (parts.length >= 8) {
                    const actionCell = getPlayContent(parts[7], 'playBlunderCube',
                        `data-pos="${parts[0]}" data-match="${parts[1]}" data-what="${parts[2]}" data-try="${parts[3]}" data-gnuscore="${parts[4]}" data-myscore="${parts[5]}" data-matchlen="${parts[6]}" data-blunder-idx="${i}"`);
                    const storedLang = localStorage.getItem('langPref');
                    if (storedLang && ['fr'].includes(storedLang.toLowerCase())) {
                        parts[7] = parts[7].slice(0, 10);
                    } else if (storedLang && ['de', 'tr'].includes(storedLang.toLowerCase())) {
                        parts[7] = parts[7].replace(/\//g, '.').replace(/(\d+)h(\d+)/, '$1:$2').slice(0, 10);
                    } else if (storedLang && ['es'].includes(storedLang.toLowerCase())) {
                        parts[7] = parts[7].replace(/(\d+)h(\d+)/, '$1:$2').replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$2/$1/$3').slice(0, 10);
                    } else {
                        parts[7] = parts[7].replace(/(\d+)h(\d+)/, '$1:$2').replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$2/$1/$3').slice(0, 10);
                    }
                    htmlCube += `<tr style="height:38px">
					<td style="text-decoration:underline dotted;" onclick="showPositionPreview('${parts[0]}:${parts[1]}', 'GNUbg ${parts[4]} - ${TextMe} ${parts[5]} [Match: ${parts[6]}]', '${parts[2]}', this)">
					${parts[7]}
					</td>
					<td>${parts[2]}</td>
					<td>${parts[3]}</td>
					<td style="border:none">${actionCell}</td>
					</tr>`;
                }
            });
            htmlCube += "</tbody></table><button class=\"clear\" onclick=\"clearBlundersList('cube')\">" + AlertClearBlun + "</button>";
        }
        blundersCube.innerHTML = htmlCube;
    }
}
async function clearBlundersList(type) {
    const confirmReset = await mbtAlert(AlertResetBlun, 1);
    if (!confirmReset) return;
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        return;
    }
    if (type === 'cp') {
        stats.checkerBlunderLogs = [];
    } else if (type === 'cube') {
        stats.cubeBlunderLogs = [];
    }
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
    displayBlunders();
    updateBlunderBadge();
}

function buildBlunderNavList(kind) {
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : null;
    } catch (e) {
        stats = null;
    }
    const logs = (kind === 'cp') ? (stats && stats.checkerBlunderLogs) : (stats && stats.cubeBlunderLogs);
    if (!Array.isArray(logs)) return [];
    const now = new Date();
    const delayMs = 10 * 24 * 60 * 60 * 1000;
    const dateFieldIndex = (kind === 'cp') ? 4 : 7;
    const eligible = [];
    logs.forEach((log, i) => {
        const parts = log.split(" / ");
        if (parts.length < dateFieldIndex + 1) return;
        const [datePart, timePart] = parts[dateFieldIndex].split(" - ");
        const [day, month, year] = datePart.split("/");
        const [hour, minute] = timePart.replace('h', ':').split(":");
        const blunderDate = new Date(year, month - 1, day, hour, minute, 0);
        if (now - blunderDate >= delayMs) {
            eligible.push(i);
        }
    });
    return eligible;
}

function playBlunderCP(btn) {
    clearMoveHints();
    let savedclockForBlunder;
    try {
        savedclockForBlunder = localStorage.getItem(CLOCK_KEY) || 'counter';
    } catch (e) {
        savedclockForBlunder = 'counter';
    }
    isCounterClockwise = (savedclockForBlunder === 'counter');
    const backgammonCanvasForBlunder = document.getElementById('backgammonBoard');
    if (backgammonCanvasForBlunder) {
        backgammonCanvasForBlunder.classList.toggle('counter-clockwise', isCounterClockwise);
    }
    const posId = btn.getAttribute('data-pos');
    const dice = btn.getAttribute('data-dice');
    const dice1 = dice.charAt(0);
    const dice2 = dice.charAt(1);
    const type = btn.getAttribute('data-type');
    const tries = parseInt(btn.getAttribute('data-try')) || 0;
    finalDice1 = parseInt(dice.charAt(0));
    finalDice2 = parseInt(dice.charAt(1));
    currentReplayData = {
        posId,
        dice,
        type,
        tries
    };
    const navList = buildBlunderNavList('cp');
    const rawIndexClicked = parseInt(btn.getAttribute('data-blunder-idx'), 10);
    navContext = {
        source: 'blunder',
        kind: 'cp',
        rank: navList.indexOf(rawIndexClicked)
    };
    updateNavArrows();
    PlayShareCP(dice1, dice2, posId);
    setSubmitMode();
    customplay = 1;
    const helpModalContent = document.querySelector('#helpModal .modal-content');
    if (helpModalContent) {
        helpModalContent.scrollTop = 0;
    }
    const modalgame = document.getElementById('gameListModal');
    if (modalgame) {
        if (window.getComputedStyle(modalgame).display !== 'none') {
            modalgame.style.display = 'none';
        }
    }
    const modalhint = document.getElementById('hintsListModal');
    if (modalhint) {
        if (window.getComputedStyle(modalhint).display !== 'none') {
            modalhint.style.display = 'none';
        }
    }
    hideModal('helpModal');
}

function playBlunderCube(btn) {
    clearMoveHints();
    let savedclockForBlunder;
    try {
        savedclockForBlunder = localStorage.getItem(CLOCK_KEY) || 'counter';
    } catch (e) {
        savedclockForBlunder = 'counter';
    }
    isCounterClockwise = (savedclockForBlunder === 'counter');
    const backgammonCanvasForBlunder = document.getElementById('backgammonBoard');
    if (backgammonCanvasForBlunder) {
        backgammonCanvasForBlunder.classList.toggle('counter-clockwise', isCounterClockwise);
    }
    const posId = btn.getAttribute('data-pos');
    const matchId = btn.getAttribute('data-match');
    const originalWhat = btn.getAttribute('data-what');
    const tries = parseInt(btn.getAttribute('data-try')) || 0;
    const gnuScore = btn.getAttribute('data-gnuscore');
    const myScore = btn.getAttribute('data-myscore');
    const matchLen = btn.getAttribute('data-matchlen');
    let shortWhat = (originalWhat === "double/no double") ? "D" : "T";
    currentReplayData = {
        posId,
        matchId,
        what: originalWhat,
        tries,
        gnuScore,
        myScore,
        matchLen,
        isCube: true
    };
    const navList = buildBlunderNavList('cube');
    const rawIndexClicked = parseInt(btn.getAttribute('data-blunder-idx'), 10);
    navContext = {
        source: 'blunder',
        kind: 'cube',
        rank: navList.indexOf(rawIndexClicked)
    };
    updateNavArrows();
    PlayShareCube(matchId, posId, gnuScore, myScore, matchLen, shortWhat);
    const helpModalContent = document.querySelector('#helpModal .modal-content');
    if (helpModalContent) {
        helpModalContent.scrollTop = 0;
    }
    const modalgame = document.getElementById('gameListModal');
    if (modalgame) {
        if (window.getComputedStyle(modalgame).display !== 'none') {
            modalgame.style.display = 'none';
        }
    }
    const modalhint = document.getElementById('hintsListModal');
    if (modalhint) {
        if (window.getComputedStyle(modalhint).display !== 'none') {
            modalhint.style.display = 'none';
        }
    }
    hideModal('helpModal');
}

function updateBlunderBadge() {
    const badgeCP = document.getElementById("blunder-count-cp");
    const badgeCube = document.getElementById("blunder-count-cube");
    let stats;
    try {
        const storedStats = localStorage.getItem(STATS_KEY);
        stats = storedStats ? JSON.parse(storedStats) : getInitialStats();
    } catch (e) {
        return;
    }
    const now = new Date();
    const delayMs = 10 * 24 * 60 * 60 * 1000;
    const countAvailable = (logs) => {
        if (!logs) return 0;
        let count = 0;
        logs.forEach(log => {
            const parts = log.split(" / ");
            const dateStr = parts[parts.length - 1].trim();
            try {
                const [datePart, timePart] = dateStr.split(" - ");
                const [day, month, year] = datePart.split("/");
                const [hour, minute] = timePart.replace('h', ':').split(":");
                const blunderDate = new Date(year, month - 1, day, hour, minute, 0);
                if (now - blunderDate >= delayMs) count++;
            } catch (err) {}
        });
        return count;
    };
    const availableCP = countAvailable(stats.checkerBlunderLogs);
    const availableCube = countAvailable(stats.cubeBlunderLogs);
    if (badgeCP) badgeCP.innerHTML = availableCP > 0 ? availableCP : "";
    if (badgeCube) badgeCube.innerHTML = availableCube > 0 ? availableCube : "";
}

function decodePositionId(posId) {
    const b64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let bitStr = "";
    for (const ch of posId) {
        const val = b64.indexOf(ch);
        if (val === -1) continue;
        bitStr += val.toString(2).padStart(6, "0");
    }
    bitStr = bitStr.slice(0, 80);
    const bytes = new Uint8Array(10);
    for (let i = 0; i < 10; i++) {
        bytes[i] = parseInt(bitStr.slice(i * 8, i * 8 + 8), 2);
    }
    let bitPos = 0;

    function getBit() {
        const byte = bytes[Math.floor(bitPos / 8)] || 0;
        const bit = (byte >> (bitPos % 8)) & 1;
        bitPos++;
        return bit;
    }
    const anBoard = [new Array(25).fill(0), new Array(25).fill(0)];
    for (let player = 0; player < 2; player++) {
        for (let point = 0; point < 25; point++) {
            let count = 0;
            while (getBit() === 1) count++;
            anBoard[player][point] = count;
        }
    }
    const board = new Array(26).fill(0);
    for (let p = 1; p <= 24; p++) {
        board[p] -= anBoard[0][24 - p];
        board[p] += anBoard[1][p - 1];
    }
    board[0] = -anBoard[0][24];
    board[25] = anBoard[1][24];
    return board;
}

function renderMyPosPreviewBoard(posId, cubeWhat) {
    const canvas = document.getElementById('mbt-alert-preview');
    let boardOk = false;
    try {
        let board = decodePositionId(posId);
        if (cubeWhat === 'take/pass') {
            const original = board;
            board = original.map((_, i) => -original[25 - i]);
        }
        const mainCanvas = document.getElementById('backgammonBoard');
        let savedclockForPreview;
        try {
            savedclockForPreview = localStorage.getItem(CLOCK_KEY) || 'counter';
        } catch (e) {
            savedclockForPreview = 'counter';
        }
        const isMirroredX = (savedclockForPreview === 'counter');
        canvas.classList.toggle('dark-mode-canvas', mainCanvas && mainCanvas.classList.contains('dark-mode-canvas'));
        canvas.classList.toggle('counter-clockwise', isMirroredX);
        const savedIsCounterClockwise = isCounterClockwise;
        isCounterClockwise = isMirroredX;
        drawPreviewBoard('mbt-alert-preview', board);
        isCounterClockwise = savedIsCounterClockwise;
        const pointLabel = document.getElementById('mbt-alert-point-label');
        if (pointLabel) {
            pointLabel.textContent = isMirroredX ? '12' : '1';
        }
        boardOk = true;
    } catch (e) {}
    canvas.style.display = boardOk ? 'block' : 'none';
    const pointLabel2 = document.getElementById('mbt-alert-point-label');
    if (pointLabel2) pointLabel2.style.display = boardOk ? 'block' : 'none';
}

function buildMyPosNoteBoxFor(kind, idx) {
    const p = parseMyPosLine(kind, loadMyPositions()[kind][idx]);
    if (!p) return null;
    const noteBox = buildMyPosNoteBox(p.note);
    noteBox.dataset.mposKind = kind;
    noteBox.dataset.mposIdx = idx;
    noteBox.dataset.mposId = p.id;
    document.getElementById('mbt-alert-preview-wrap').insertAdjacentElement('afterend', noteBox);
    return noteBox;
}

function renderMyPosPreviewMessage(gnubgId, infoText, cubeWhat) {
    const message = document.getElementById('mbt-alert-message');
    if (!message) return;
    let html = gnubgId + "<br>" + infoText;
    html = html.replace("GNUbg", getUnderlinedName("GNUbg", playerColor));
    html = html.replace(TextMe, getUnderlinedName(TextMe, opponentColor));
    message.innerHTML = html;
}

async function showPositionPreview(gnubgId, infoText, cubeWhat, triggerEl, okLabel, myPosCtx) {
    const posId = gnubgId.split(':')[0];
    renderMyPosPreviewBoard(posId, cubeWhat);
    let noteBox = null;
    if (myPosCtx && MYPOS_NOTE_ENABLED) {
        noteBox = buildMyPosNoteBoxFor(myPosCtx.kind, myPosCtx.idx);
    }
    if (myPosCtx && MYPOS_PREVIEW_NAV_ENABLED) {
        const navList = buildMyPosNavList(myPosCtx.kind);
        mbtPosPreviewNav = {
            kind: myPosCtx.kind,
            list: navList,
            position: navList.indexOf(myPosCtx.idx)
        };
    } else {
        mbtPosPreviewNav = null;
    }
    updateMyPosPreviewNavArrows();
    const replayBtn = triggerEl ? (triggerEl.closest('tr')?.querySelector('button[data-mypos-play]') || triggerEl.closest('tr')?.querySelector('button')) : null;
    if (replayBtn) {
        const alertPromise = mbtAlert(gnubgId + "\n" + infoText, 1, {
            cancel: TextClose,
            ok: okLabel || TextRetryBlun
        });
        attachMyPosEditButton(noteBox);
        renderMyPosPreviewMessage(gnubgId, infoText, cubeWhat);
        const confirmed = await alertPromise;
        document.getElementById('mbt-alert-preview').style.display = 'none';
        const pointLabel2 = document.getElementById('mbt-alert-point-label');
        if (pointLabel2) pointLabel2.style.display = 'none';
        finalizeMyPosNoteBox(document.getElementById('mbt-alert-note-box'));
        let liveReplayBtn = replayBtn;
        if (mbtPosPreviewNav) {
            const liveKind = mbtPosPreviewNav.kind;
            const liveIdx = mbtPosPreviewNav.list[mbtPosPreviewNav.position];
            const liveBtn = document.querySelector('#mypos' + (liveKind === 'cube' ? 'Cube' : 'CP') + ' button[data-act="play"][data-kind="' + liveKind + '"][data-idx="' + liveIdx + '"]');
            if (liveBtn) liveReplayBtn = liveBtn;
        }
        mbtPosPreviewNav = null;
        updateMyPosPreviewNavArrows();
        if (confirmed) {
            liveReplayBtn.click();
        }
    } else {
        const alertPromise = mbtAlert(gnubgId + "\n" + infoText, 0);
        attachMyPosEditButton(noteBox);
        renderMyPosPreviewMessage(gnubgId, infoText, cubeWhat);
        await alertPromise;
        document.getElementById('mbt-alert-preview').style.display = 'none';
        const pointLabel2 = document.getElementById('mbt-alert-point-label');
        if (pointLabel2) pointLabel2.style.display = 'none';
        finalizeMyPosNoteBox(document.getElementById('mbt-alert-note-box'));
        mbtPosPreviewNav = null;
        updateMyPosPreviewNavArrows();
    }
}

// ####################
// ### MY POSITIONS (Mark) ###
// ####################

const MYPOS_KEY = 'backgammonMyPositions';
const MYPOS_MAX = 501;
const MYPOS_SEP = " / ";
const MYPOS_TAG_NONE = "0";
const MYPOS_NOTE_ENABLED = 1;
const MYPOS_PREVIEW_NAV_ENABLED = 1;
const MYPOS_RE_ID = /^[A-Za-z0-9+/]{8,14}$/;
const MYPOS_RE_DATE = /^\d{2}\/\d{2}\/\d{4} - \d{2}h\d{2}$/;
let myPosLastPlayed = null;
const myPosOpen = {
    cp: null,
    cube: null
};
let navContext = null;
let mbtPosPreviewNav = null;

function getMyPosTags() {
    return [{
            key: "1",
            label: TextMyPosTag1
        },
        {
            key: "2",
            label: TextMyPosTag2
        },
        {
            key: "3",
            label: TextMyPosTag3
        },
        {
            key: "4",
            label: TextMyPosTag4
        },
        {
            key: "5",
            label: TextMyPosTag5
        },
        {
            key: "6",
            label: TextMyPosTag6
        },
        {
            key: "7",
            label: TextMyPosTag7
        },
        {
            key: "8",
            label: TextMyPosTag8
        }
    ];
}

function loadMyPositions() {
    let data = null;
    try {
        data = JSON.parse(localStorage.getItem(MYPOS_KEY));
    } catch (e) {
        data = null;
    }
    if (!data || typeof data !== 'object') data = {};
    if (!Array.isArray(data.cp)) data.cp = [];
    if (!Array.isArray(data.cube)) data.cube = [];
    return data;
}

function saveMyPositions(data) {
    try {
        localStorage.setItem(MYPOS_KEY, JSON.stringify(data));
        return true;
    } catch (e) {
        return false;
    }
}


function parseMyPosLine(kind, line) {
    if (typeof line !== 'string') return null;
    const p = line.split(MYPOS_SEP);
    if (kind === 'cp') {
        if (p.length < 5) return null;
        const o = {
            posId: p[0],
            dice: p[1],
            type: p[2] === "-" ? "" : p[2],
            date: p[3],
            tag: p[4],
            matchId: (p[5] === undefined || p[5] === "-") ? "" : p[5],
            note: p.length > 6 ? p.slice(6).join(MYPOS_SEP).slice(0, 300) : ""
        };
        if (!MYPOS_RE_ID.test(o.posId)) return null;
        if (!/^[1-6]{2}$/.test(o.dice)) return null;
        if (o.type !== "" && o.type !== "opening" && o.type !== "middle" && o.type !== "bearoff") return null;
        if (!MYPOS_RE_DATE.test(o.date)) return null;
        if (!/^[0-8]$/.test(o.tag)) return null;
        if (o.matchId !== "" && !MYPOS_RE_ID.test(o.matchId)) return null;
        o.id = o.posId + "|" + o.dice;
        return o;
    }
    if (kind === 'cube') {
        if (p.length < 8) return null;
        const o = {
            posId: p[0],
            matchId: p[1],
            what: p[2],
            gnu: p[3],
            my: p[4],
            len: p[5],
            date: p[6],
            tag: p[7],
            note: p.length > 8 ? p.slice(8).join(MYPOS_SEP).slice(0, 300) : ""
        };
        if (!MYPOS_RE_ID.test(o.posId) || !MYPOS_RE_ID.test(o.matchId)) return null;
        if (o.what !== "double/no double" && o.what !== "take/pass") return null;
        if (!/^\d{1,3}$/.test(o.gnu) || !/^\d{1,3}$/.test(o.my) || !/^\d{1,3}$/.test(o.len)) return null;
        if (!MYPOS_RE_DATE.test(o.date)) return null;
        if (!/^[0-8]$/.test(o.tag)) return null;
        o.id = o.posId + "|" + o.matchId + "|" + o.what;
        return o;
    }
    return null;
}

function escapeMyPosNoteHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function saveMyPosNote(kind, idx, expectedId, noteText) {
    const data = loadMyPositions();
    const now = parseMyPosLine(kind, data[kind][idx]);
    if (!now || now.id !== expectedId) return false;
    const clean = String(noteText || "").trim().slice(0, 300);
    if (clean === now.note) return false;
    const headCount = (kind === 'cp') ? 6 : 8;
    const parts = data[kind][idx].split(MYPOS_SEP).slice(0, headCount);
    data[kind][idx] = clean ? parts.concat([clean]).join(MYPOS_SEP) : parts.join(MYPOS_SEP);
    saveMyPositions(data);
    return true;
}

function buildMyPosNoteBox(noteText) {
    const box = document.createElement('div');
    box.id = 'mbt-alert-note-box';
    box.style.cssText = "margin:10px 0 0 0; text-align:center;";
    box.dataset.mposNoteOriginal = noteText || "";
    const display = document.createElement('div');
    display.style.cssText = "height:6em; line-height:1.5em; overflow-y:auto; white-space:pre-wrap; word-wrap:break-word; font-size:16px; margin-bottom:10px;";
    display.textContent = noteText || TextMyPosNoteEmpty;
    box.appendChild(display);
    return box;
}

function attachMyPosEditButton(noteBox) {
    if (!noteBox) return;
    const actions = document.getElementById('mbt-alert-actions');
    if (!actions) return;
    const oldEditBtn = document.getElementById('mbt-note-editbtn');
    if (oldEditBtn) oldEditBtn.remove();
    const oldCounter = document.getElementById('mbt-note-counter');
    if (oldCounter) oldCounter.remove();
    const display = noteBox.querySelector('div');
    const editBtn = document.createElement('button');
    editBtn.id = 'mbt-note-editbtn';
    editBtn.type = 'button';
    editBtn.textContent = TextMyPosNoteEdit;
    editBtn.style.cssText = "flex: 1 1 0; min-width: 0; max-width: 160px; padding: 10px 16px; font-size: 16px; cursor: pointer; border-radius: 5px; border: none; font-family: 'Afacad Flux'; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; background-color: transparent; border-bottom: 1px solid var(--color-medium); color: var(--color-light);";
    editBtn.onclick = () => {
        const ta = document.createElement('textarea');
        ta.maxLength = 300;
        ta.value = noteBox.dataset.mposNoteOriginal || "";
        ta.style.cssText = "width:100%; height:6em; line-height:1.5em; overflow-y:auto; font-size:16px; font-family:'Afacad Flux'; background-color:var(--color-light); color:var(--color-text); border:0; padding:6px; box-sizing:border-box; resize:none; margin-bottom:10px;";
        display.remove();
        editBtn.remove();
        noteBox.appendChild(ta);
        ta.focus();
        const counter = document.createElement('div');
        counter.id = 'mbt-note-counter';
        counter.style.cssText = "flex: 1 1 0; min-width: 0; max-width: 160px; padding: 10px 16px; font-size: 16px; font-family: 'Afacad Flux'; font-weight: 500; color: var(--color-light); text-align: center; box-sizing: border-box; cursor: pointer;";
        counter.textContent = ta.value.length + "/300";
        ta.addEventListener('input', () => {
            counter.textContent = ta.value.length + "/300";
        });
        counter.onclick = () => {
            saveMyPosNote(noteBox.dataset.mposKind, parseInt(noteBox.dataset.mposIdx, 10), noteBox.dataset.mposId, ta.value);
            renderMyPositions();
            noteBox.dataset.mposNoteOriginal = String(ta.value || "").trim().slice(0, 300);
            display.textContent = noteBox.dataset.mposNoteOriginal || TextMyPosNoteEmpty;
            ta.remove();
            counter.remove();
            noteBox.appendChild(display);
            actions.insertBefore(editBtn, actions.firstChild);
        };
        actions.insertBefore(counter, actions.firstChild);
    };
    actions.insertBefore(editBtn, actions.firstChild);
}

function finalizeMyPosNoteBox(box) {
    if (!box) return;
    const ta = box.querySelector('textarea');
    if (ta) {
        saveMyPosNote(box.dataset.mposKind, parseInt(box.dataset.mposIdx, 10), box.dataset.mposId, ta.value);
        renderMyPositions();
    }
    box.remove();
}

function myPosNowStamp() {

    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).format(new Date()).replace(/[\s,]+/, ' - ').replace(':', 'h');
}

function formatMyPosDate(dateStr) {

    let lang = '';
    try {
        lang = (localStorage.getItem('langPref') || '').toLowerCase();
    } catch (e) {}
    if (lang === 'fr') {
        return dateStr.slice(0, 10);
    } else if (lang === 'de' || lang === 'tr') {
        return dateStr.replace(/\//g, '.').replace(/(\d+)h(\d+)/, '$1:$2').slice(0, 10);
    }
    return dateStr.replace(/(\d+)h(\d+)/, '$1:$2').replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$2/$1/$3').slice(0, 10);
}


function getMyPosCandidate() {
    const posId = window.positionID;
    if (typeof posId !== 'string' || !MYPOS_RE_ID.test(posId.trim())) return null;
    const pos = posId.trim();
    if (IsItCube === 0) {
        const d1 = document.getElementById('dice-1-final');
        const d2 = document.getElementById('dice-2-final');
        const dice = (((d1 ? d1.textContent : "") + (d2 ? d2.textContent : "")).replace(/\s/g, '')).split('').sort().reverse().join('');
        if (!/^[1-6]{2}$/.test(dice)) return null;
        let type = "";
        if (currentReplayData && !currentReplayData.isCube) {
            type = currentReplayData.type || "";
        } else if (customplay === 0) {
            type = window.currentGameType || ((typeof gameSettings !== 'undefined' && gameSettings && gameSettings.type) ? gameSettings.type : "");
        }
        if (type !== "opening" && type !== "middle" && type !== "bearoff") type = "";

        //let matchId = (customplay === 0 && typeof window.positionMatch === 'string') ? window.positionMatch.trim() : "";
        let matchId = (typeof window.positionMatch === 'string') ? window.positionMatch.trim() : "";
        if (!MYPOS_RE_ID.test(matchId)) matchId = "";
        const line = [pos, dice, type || "-", myPosNowStamp(), MYPOS_TAG_NONE, matchId || "-"].join(MYPOS_SEP);
        return {
            kind: 'cp',
            line: line,
            id: pos + "|" + dice
        };
    }
    const matchId = (typeof window.positionMatch === 'string') ? window.positionMatch.trim() : "";
    if (!MYPOS_RE_ID.test(matchId)) return null;
    if (what !== "double/no double" && what !== "take/pass") return null;
    const gnu = String(window.gnubgScore);
    const my = String(window.somebodyScore);
    const len = String(limitLength);
    if (!/^\d{1,3}$/.test(gnu) || !/^\d{1,3}$/.test(my) || !/^\d{1,3}$/.test(len)) return null;
    const line = [pos, matchId, what, gnu, my, len, myPosNowStamp(), MYPOS_TAG_NONE].join(MYPOS_SEP);
    return {
        kind: 'cube',
        line: line,
        id: pos + "|" + matchId + "|" + what
    };
}

function isMyPosMarked(candidate) {
    const list = loadMyPositions()[candidate.kind];
    return list.some(l => {
        const p = parseMyPosLine(candidate.kind, l);
        return p && p.id === candidate.id;
    });
}


function myPosButtonHtml() {
    let c = null;
    try {
        c = getMyPosCandidate();
    } catch (e) {
        c = null;
    }
    if (!c) return "";
    const marked = isMyPosMarked(c);
    return "<button id=\"markpos\" onclick=\"markPosition(this)\"" + (marked ? " disabled" : "") + ">" + (marked ? TextMarked : TextMark) + "</button>";
}

async function markPosition(btn) {
    if (!btn || btn.disabled) return;
    const c = getMyPosCandidate();
    if (!c) return;
    const data = loadMyPositions();
    if (isMyPosMarked(c)) {
        btn.disabled = true;
        btn.textContent = TextMarked;
        return;
    }
    if (data[c.kind].length >= MYPOS_MAX) {
        await mbtAlert(AlertMyPosFull, 0);
        return;
    }
    data[c.kind].push(c.line);
    if (!saveMyPositions(data)) return;
    btn.disabled = true;
    btn.textContent = TextMarked;
}

function renderMyPositions() {
    const containers = {
        cp: document.getElementById('myposCP'),
        cube: document.getElementById('myposCube')
    };
    if (!containers.cp && !containers.cube) return;
    const data = loadMyPositions();
    const tags = getMyPosTags();
    const sections = [{
        key: MYPOS_TAG_NONE,
        label: TextMyPosUnclassified
    }].concat(tags);
    ['cp', 'cube'].forEach(kind => {
        const container = containers[kind];
        if (!container) return;
        const list = data[kind];
        const byTag = {};
        for (let i = list.length - 1; i >= 0; i--) {
            const p = parseMyPosLine(kind, list[i]);
            if (!p) continue;
            if (!byTag[p.tag]) byTag[p.tag] = [];
            byTag[p.tag].push({
                p: p,
                idx: i
            });
        }
        let html = "";
        let openStillExists = false;
        sections.forEach(sec => {
            const rows = byTag[sec.key] || [];
            if (rows.length === 0 && sec.key !== MYPOS_TAG_NONE) return;
            const isOpen = (myPosOpen[kind] === sec.key);
            if (isOpen) openStillExists = true;
            html += "<h3 data-tag=\"" + sec.key + "\">" + rows.length + " " + sec.label + " <span class=\"mypos-toggle-icon\">" + (isOpen ? "-" : "+") + "</span></h3>";
            html += "<div" + (isOpen ? " style=\"display:block\"" : "") + ">";
            if (rows.length === 0) {
                html += "<p>" + TextMyPosEmpty + "</p>";
            } else {
                html += "<table><tbody>";
                rows.forEach(r => {
                    const p = r.p;
                    let typeLabel;
                    if (kind === 'cp') {
                        typeLabel = p.type === "opening" ? TypeOpen : p.type === "middle" ? TypeMid : p.type === "bearoff" ? TypeEnd : "-";
                    } else {
                        typeLabel = (p.len === "0") ? CubeHintMoney : (TextMyPosMatch + " " + p.len);
                    }
                    const isLast = myPosLastPlayed && myPosLastPlayed.kind === kind && myPosLastPlayed.id === p.id;
                    const attrs = "data-kind=\"" + kind + "\" data-idx=\"" + r.idx + "\"";
                        html += "<tr" + (isLast ? " class=\"mypos-last\"" : "") + " style=\"height:38px\">" +
                        "<td style=\"text-decoration:underline dotted;\" data-act=\"preview\" " + attrs + ">" + formatMyPosDate(p.date) + ((MYPOS_NOTE_ENABLED && p.note) ? " &bull;" : "") + "</td>" +
                        "<td>" + typeLabel + "</td>" +
                        "<td><button data-act=\"tag\" " + attrs + " style=\"display:inline\">" + TextMyPosTag + "</button></td>" +
                        "<td style=\"border:none\"><button data-act=\"play\" data-mypos-play=\"1\" " + attrs + " style=\"display:inline\">" + TextPlayRun + "</button></td>" +
                        "</tr>";
                });
                html += "</tbody></table>";
            }
            html += "</div><br/>";
        });
        if (!openStillExists) myPosOpen[kind] = null;
        html += "<p style=\"text-align:right;opacity:0.15;\"><i>" + list.length + "/" + MYPOS_MAX + "</i></p>";
        container.innerHTML = html;
    });
}

function toggleMyPosSection(h) {
    const section = h.parentElement;
    const kind = (section && section.id === 'myposCube') ? 'cube' : 'cp';
    const span = h.querySelector('.mypos-toggle-icon');
    const content = h.nextElementSibling;
    if (!span || !content) return;
    const wasOpen = (content.style.display === "block");
    section.querySelectorAll('h3').forEach(x => {
        const s = x.querySelector('.mypos-toggle-icon');
        const c = x.nextElementSibling;
        if (s && c && c.style.display === "block") {
            c.style.display = "none";
            s.textContent = "+";
        }
    });
    if (wasOpen) {
        myPosOpen[kind] = null;
    } else {
        content.style.display = "block";
        span.textContent = "-";
        myPosOpen[kind] = h.dataset.tag;
        h.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const tab = document.getElementById("mypos-tab");
    if (!tab) return;
    tab.addEventListener("click", (event) => {
        const h = event.target.closest("h3");
        if (h && tab.contains(h) && h.dataset.tag !== undefined) {
            toggleMyPosSection(h);
            return;
        }
        const el = event.target.closest("[data-act]");
        if (!el || !tab.contains(el)) return;
        const kind = el.dataset.kind;
        const idx = parseInt(el.dataset.idx, 10);
        if ((kind !== 'cp' && kind !== 'cube') || isNaN(idx)) return;
        if (el.dataset.act === 'preview') previewMyPosition(kind, idx, el);
        else if (el.dataset.act === 'tag') changeMyPosTag(kind, idx);
        else if (el.dataset.act === 'play') playMyPosition(kind, idx);
    });
});

function previewMyPosition(kind, idx, td) {
    const p = parseMyPosLine(kind, loadMyPositions()[kind][idx]);
    if (!p) return;
    if (kind === 'cp') {
        showPositionPreview(p.matchId ? (p.posId + ":" + p.matchId) : p.posId, TextDice + " " + p.dice, undefined, td, TextPlayRun, { kind: kind, idx: idx });
    } else {
        showPositionPreview(p.posId + ":" + p.matchId, "GNUbg " + p.gnu + " - " + TextMe + " " + p.my + " [Match: " + p.len + "]", p.what, td, TextPlayRun, { kind: kind, idx: idx });
    }
}

function mbtTagPicker(currentKey) {
    return new Promise((resolve) => {
        const modal = document.getElementById('mbt-modal-alert');
        const message = document.getElementById('mbt-alert-message');
        const actions = document.getElementById('mbt-alert-actions');
        message.innerText = '';
        message.style.display = 'none';
        actions.innerHTML = '';
        actions.classList.add('mbt-tag-list');
        modal.style.display = 'flex';
        const dismiss = (result) => {
            modal.style.display = 'none';
            message.style.display = '';
            actions.classList.remove('mbt-tag-list');
            actions.innerHTML = '';
            document.removeEventListener('keydown', escHandler);
            resolve(result);
        };
        const escHandler = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                dismiss(null);
            }
        };
        document.addEventListener('keydown', escHandler);
        
      const addBtn = (label, value, isCurrent) => {
            const b = document.createElement('button');
            b.className = 'mbt-tag-btn';
            const wrap = document.createElement('span');
            wrap.className = 'mbt-tag-label-wrap';
            const dot = document.createElement('span');
            dot.className = 'mbt-tag-dot';
            dot.textContent = isCurrent ? '\u25CF' : '';
            wrap.appendChild(dot);
            wrap.appendChild(document.createTextNode(label));
            b.appendChild(wrap);
            b.onclick = () => dismiss(value);
            actions.appendChild(b);
        };
        getMyPosTags().forEach(t => addBtn(t.label, t.key, currentKey === t.key));
        addBtn(TextMyPosUnclassified, MYPOS_TAG_NONE, currentKey === MYPOS_TAG_NONE);
        addBtn(TextMyPosDelete, 'delete', false);
        const btnCancel = document.createElement('button');
        btnCancel.innerText = "OK";
        btnCancel.style.cssText = "padding: 10px 30px; font-size: 16px; cursor: pointer; border-radius: 5px; border: none; font-family: 'Afacad Flux'; font-weight: 500; min-width: 100px; background-color: var(--color-light); color: var(--color-accent); margin-top: 10px; border-top: 1px solid var(--color-light); align-self: flex-end; width: auto;";
        btnCancel.onclick = () => dismiss(null);
        actions.appendChild(btnCancel);
    });
}

async function changeMyPosTag(kind, idx) {
    let data = loadMyPositions();
    const before = parseMyPosLine(kind, data[kind][idx]);
    if (!before) return;
    const choice = await mbtTagPicker(before.tag);
    if (choice === null) return;
    let confirmed = true;
    if (choice === 'delete') {
        confirmed = await mbtAlert(AlertMyPosDelete, 1);
    }
    if (!confirmed) return;
    data = loadMyPositions();
    const now = parseMyPosLine(kind, data[kind][idx]);
    if (!now || now.id !== before.id) return;
    if (choice === 'delete') {
        data[kind].splice(idx, 1);
        if (myPosLastPlayed && myPosLastPlayed.kind === kind && myPosLastPlayed.id === before.id) myPosLastPlayed = null;
    } else {
        if (choice === now.tag) return;
        const parts = data[kind][idx].split(MYPOS_SEP);
        parts[kind === 'cp' ? 4 : 7] = choice;
        data[kind][idx] = parts.join(MYPOS_SEP);
    }
    saveMyPositions(data);
    renderMyPositions();
}

function buildMyPosNavList(kind) {
    const data = loadMyPositions();
    const list = data[kind];
    const tags = getMyPosTags();
    const sectionKeys = [MYPOS_TAG_NONE].concat(tags.map(t => t.key));
    const byTag = {};
    for (let i = list.length - 1; i >= 0; i--) {
        const p = parseMyPosLine(kind, list[i]);
        if (!p) continue;
        if (!byTag[p.tag]) byTag[p.tag] = [];
        byTag[p.tag].push(i);
    }
    const nav = [];
    sectionKeys.forEach(key => {
        (byTag[key] || []).forEach(rawIdx => nav.push(rawIdx));
    });
    return nav;
}

function playMyPosition(kind, idx) {
    const p = parseMyPosLine(kind, loadMyPositions()[kind][idx]);
    if (!p) return;
    clearMoveHints();
    let savedclockForMyPos;
    try {
        savedclockForMyPos = localStorage.getItem(CLOCK_KEY) || 'counter';
    } catch (e) {
        savedclockForMyPos = 'counter';
    }
    isCounterClockwise = (savedclockForMyPos === 'counter');
    const backgammonCanvasForMyPos = document.getElementById('backgammonBoard');
    if (backgammonCanvasForMyPos) {
        backgammonCanvasForMyPos.classList.toggle('counter-clockwise', isCounterClockwise);
    }
    currentReplayData = null;
    myPosLastPlayed = {
        kind: kind,
        id: p.id
    };
    const navList = buildMyPosNavList(kind);
    navContext = {
        source: 'mypos',
        kind: kind,
        list: navList,
        position: navList.indexOf(idx)
    };
    updateNavArrows();
    const noteForShare = MYPOS_NOTE_ENABLED ? p.note : undefined;
    if (kind === 'cp') {
        finalDice1 = parseInt(p.dice.charAt(0));
        finalDice2 = parseInt(p.dice.charAt(1));
        PlayShareCP(p.dice.charAt(0), p.dice.charAt(1), p.posId, noteForShare);
        setSubmitMode();
    } else {
        const shortWhat = (p.what === "double/no double") ? "D" : "T";
        PlayShareCube(p.matchId, p.posId, p.gnu, p.my, p.len, shortWhat, undefined, noteForShare);
    }
    customplay = 1;
    const helpModalContent = document.querySelector('#helpModal .modal-content');
    if (helpModalContent) {
        helpModalContent.scrollTop = 0;
    }
    const modalgame = document.getElementById('gameListModal');
    if (modalgame) {
        if (window.getComputedStyle(modalgame).display !== 'none') {
            modalgame.style.display = 'none';
        }
    }
    const modalhint = document.getElementById('hintsListModal');
    if (modalhint) {
        if (window.getComputedStyle(modalhint).display !== 'none') {
            modalhint.style.display = 'none';
        }
    }
    hideModal('helpModal');
}


function importMyPositions(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (!Array.isArray(raw.cp) && !Array.isArray(raw.cube)) return;
    const clean = {
        cp: [],
        cube: []
    };
    ['cp', 'cube'].forEach(kind => {
        const src = Array.isArray(raw[kind]) ? raw[kind] : [];
        const seen = new Set();
        src.forEach(line => {
            const p = parseMyPosLine(kind, line);
            if (p && !seen.has(p.id)) {
                seen.add(p.id);
                clean[kind].push(line);
            }
        });
        if (clean[kind].length > MYPOS_MAX) clean[kind] = clean[kind].slice(-MYPOS_MAX);
    });
    saveMyPositions(clean);
}

// ################
// ### DAILY CHECK IN ###
// ################
function getTodayDateString() {
    const now = new Date();
    now.setDate(now.getDate() + 0);
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    }).format(now);
}

function getDailyCheckInStatus(logs) {
    const validLogs = (logs || []).filter(e => e.avgEquityLoss !== null && !e.cancelled);
    if (validLogs.length < 6) return 'nodata';
    const recent = validLogs.slice(0, 5);
    const older = validLogs.slice(5, 40);
    if (older.length === 0) return 'nodata';
    const avgRecent = recent.reduce((s, e) => s + e.avgEquityLoss, 0) / recent.length;
    const avgOlder = older.reduce((s, e) => s + e.avgEquityLoss, 0) / older.length;
    const diff = avgRecent - avgOlder;
    if (diff > 0.005) return 'progress';
    if (diff < -0.005) return 'decline';
    return 'stagnant';
}

function buildDailyGraph(logs) {
    const validLogs = logs.filter(e => e.avgEquityLoss !== null && !e.cancelled);
    if (validLogs.length === 0) return '';
    const chronological = [...validLogs].reverse();
    const DOT_SIZE = 8;
    const GRAPH_H = 120;
    const LINE_Y = GRAPH_H / 2;
    const PADDING = 2;
    const MAX_DEV = LINE_Y - PADDING;
    const n = chronological.length;
    const values = chronological.map(e => e.avgEquityLoss);
    const mean = values.reduce((a, b) => a + b, 0) / n;
    const maxAbs = Math.max(...values.map(v => Math.abs(v - mean))) || 1;
    const tops = chronological.map(entry => {
        const deviation = entry.avgEquityLoss - mean;
        const offset = (deviation / maxAbs) * MAX_DEV;
        return LINE_Y - offset - DOT_SIZE / 2;
    });
    const minTop = Math.min(...tops);
    const maxTop = Math.max(...tops) + DOT_SIZE;
    const cropTop = Math.max(0, minTop - PADDING);
    const cropBottom = Math.min(GRAPH_H, maxTop + PADDING);
    const croppedH = cropBottom - cropTop;
    const lineY_cropped = LINE_Y - cropTop;
    const polylinePoints = chronological
        .map((_, i) => `${i * 2.5},${(tops[i] - cropTop + DOT_SIZE / 2).toFixed(1)}`)
        .join(' ');
    let dotsHtml = '';
    chronological.forEach((entry, i) => {
        const leftPct = i * 2.5;
        const top = tops[i] - cropTop;
        dotsHtml += `<div class="daily-dot" style="left:${leftPct.toFixed(2)}%;top:${top.toFixed(1)}px;" title="${entry.date} : ${entry.avgEquityLoss.toFixed(3)}"></div>`;
    });
    return `
        <div class="daily-graph" style="height:${croppedH.toFixed(1)}px;">
            <div class="daily-graph-line" style="top:${lineY_cropped.toFixed(1)}px;"></div>
            <svg viewBox="0 0 100 ${croppedH.toFixed(1)}" preserveAspectRatio="none"
                 style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;">
                <polyline points="${polylinePoints}" fill="none" stroke="var(--color-accent)" stroke-width="0.25" opacity="0.6"/>
            </svg>
            ${dotsHtml}
        </div>`;
}

function displayDailyCheckIn() {
    const container = document.getElementById('daily-checkin-content');
    if (!container) return;
    let stats;
    try {
        const stored = localStorage.getItem(STATS_KEY);
        stats = stored ? JSON.parse(stored) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    const allLogs = stats.dailyCheckInLogs || [];
    const logs = allLogs.filter(e => e.avgEquityLoss !== null && !e.cancelled);
    const today = getTodayDateString();
    const lastAttempt = stats.dailyCheckInLastAttempt || '';
    const alreadyDone = (stats.dailyCheckInLastAttempt || '') === today;
    const btnLabel = alreadyDone ? TextDailyBtnDone : TextDailyBtn;
    const btnDisabled = alreadyDone ? 'disabled' : '';
    const statusKey = getDailyCheckInStatus(logs);
    let statusText = TextDailyNoData;
    let statusClass = 'daily-status-neutral';
    if (statusKey === 'progress') {
        statusText = TextDailyProgress;
        statusClass = 'daily-status-progress';
    } else if (statusKey === 'stagnant') {
        statusText = TextDailyStagnant;
        statusClass = 'daily-status-stagnant';
    } else if (statusKey === 'decline') {
        statusText = TextDailyDecline;
        statusClass = 'daily-status-decline';
    }
    const displayLogs = logs.slice(0, 40);
    const graphHtml = buildDailyGraph(displayLogs);
    let tableHtml = '';
    if (displayLogs.length === 0) {
        tableHtml = `<p>${TextDailyEmpty}</p>`;
    } else {
        tableHtml = `<table><thead><tr><th>${TextDailyDate}</th><th>${TextDailyAvg}</th></tr></thead><tbody>`;
        displayLogs.forEach((entry, index) => {

            const storedLang = localStorage.getItem('langPref');
            if (storedLang && ['fr', 'es'].includes(storedLang.toLowerCase())) {
                entry.date = entry.date;
            } else if (storedLang && ['fr', 'de', 'tr', 'es'].includes(storedLang.toLowerCase())) {
                entry.date = entry.date.replace(/\//g, '.');
            } else {
                entry.date = entry.date.replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$2/$1/$3');
            }


            const bold = index === 0 ? ' style="font-weight:bold;"' : '';
            tableHtml += `<tr${bold}><td>${entry.date}</td><td>${entry.avgEquityLoss.toFixed(3)}</td></tr>`;
        });
        tableHtml += '</tbody></table>';
    }
    container.innerHTML = `
        <br/>
        <p class="daily-status ${statusClass}">${statusText}</p>
        <br/>
        ${graphHtml}
        <br/>
        <button ${btnDisabled} onclick="startDailyCheckIn()" class="daily-start-btn">${btnLabel}</button>
        <br/>
        ${tableHtml}
    `;
}
async function dailyCheckInNext() {
    if (!dailyCheckInActive) return;
    if (dailyCheckInIndex >= DAILY_SEQUENCE.length) {
        endDailyCheckIn();
        return;
    }
    const isCP = DAILY_SEQUENCE[dailyCheckInIndex];
    const elements = [
        'virtual-keyboard', 'virtual-keyboardcube',
        'dice1cube', 'cubeMatch',
        'dice1top', 'dice2top', 'command_text'
    ];
    elements.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.opacity = '0';
    });
    if (isCP) {
        IsItCube = 0;
        lastMixWasCube = false;
        mbtCheckerPlay();
        await sequenceCommand("set cube use off", SequenceTimeMove);
        await sequenceCommand("set jacoby off", SequenceTimeMove);
        await sequenceCommand("set matchlength 0", SequenceTimeMove);
        await sequenceCommand("new match", SequenceTimeMove);
        runSimulation();
        await waitForText('run_anwser', TextTurn);
    } else {
        IsItCube = 1;
        lastMixWasCube = true;
        mbtCube();
        await sequenceCommand("set cube use on", SequenceTimeMove);
        await sequenceCommand("set crawford off", SequenceTimeMove);
        await sequenceCommand("set beavers 0", SequenceTimeMove);
        runSimulationcube();
        await waitForText('cube_anwser', TextTurnCube);
    }
    document.getElementById('hintsListModal').style.display = 'none';
    document.getElementById('gameListModal').style.display = 'none';
    elements.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.opacity = '1';
    });
}
async function startDailyCheckIn() {
    document.getElementById('tutoModal').style.display = 'none';
    updateDiceColors();
    let stats;
    try {
        const stored = localStorage.getItem(STATS_KEY);
        stats = stored ? JSON.parse(stored) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    const allLogs = stats.dailyCheckInLogs || [];
    const today = getTodayDateString();
    if ((stats.dailyCheckInLastAttempt || '') === today) {
        mbtAlert(TextDailyBtnDone, 0);
        return;
    }
    dailyCheckInSavedGameType = activeGameType;
    dailyCheckInSavedMatchType = activeMatchLength;
    activeGameType = 1;
    activeMatchLength = 1;
    dailyCheckInActive = true;
    dailyCheckInRemaining = dailyCheckInTotal;
    dailyCheckInCollected = 0;
    dailyCheckInEquitySum = 0;
    dailyCheckInIndex = 0;
    hideModal('helpModal');
    IsItCube = 0;
    IsItMix = 1;
    IsItPip = 0;
    gainGuessPending = false;
    document.querySelectorAll('.hide-in-mix-or-pip').forEach(el => el.style.display = 'none');
    const elements = [
        'virtual-keyboard', 'virtual-keyboardcube',
        'dice1cube', 'cubeMatch',
        'dice1top', 'dice2top', 'command_text'
    ];
    elements.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.opacity = '0';
    });
    updateDailyCheckInCounter();
    document.getElementById('run_simulation').disabled = true;
    document.getElementById('run_simulationcube').disabled = true;
    document.getElementById('mbt-button').disabled = true;
    setSubmitMode();
    updateCommandText();
    moveDraft.from = null;
    moveDraft.moves = [];
    updateCommandText();
    setSubmitButtonState(true);
    clearMoveHints();
    setSubmitMode();
    mbtCheckerPlay();
    await sequenceCommand("set cube use off", SequenceTimeMove);
    await sequenceCommand("set jacoby off", SequenceTimeMove);
    await sequenceCommand("new game", SequenceTimeMove);
    document.getElementById('hintsListModal').style.display = 'none';
    document.getElementById('gameListModal').style.display = 'none';
    customplay = 0;
    runSimulation();
    await waitForText('run_anwser', TextTurn);
    const elementsToRestore = [
        'virtual-keyboard', 'virtual-keyboardcube',
        'dice1cube', 'cubeMatch',
        'dice1top', 'dice2top', 'command_text'
    ];
    elementsToRestore.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.opacity = '1';
    });
    document.getElementById('mbt-button').disabled = false;
}

function updateDailyCheckInCounter() {
    const bouton = document.getElementById('mbt-button');
    if (!bouton) return;
    bouton.textContent = dailyCheckInRemaining;
    bouton.dataset.state = 'daily';
}

function restoreGameModes() {
    activeGameType = dailyCheckInSavedGameType;
    activeMatchLength = dailyCheckInSavedMatchType;
    const btnCP = document.getElementById('single-gametype-selector');
    const btnCube = document.getElementById('single-match-selector');
    if (btnCP) updateGameTypeButton(btnCP);
    if (btnCube) updateMatchLengthButton(btnCube);
}
async function cancelDailyCheckIn() {
    const confirmed = await mbtAlert(AlertDailyCancel, 1);
    if (!confirmed) return;
    dailyCheckInActive = false;
    dailyCheckInRemaining = 0;
    dailyCheckInCollected = 0;
    dailyCheckInEquitySum = 0;
    dailyCheckInIndex = 0;
    restoreGameModes();
    let stats;
    try {
        const stored = localStorage.getItem(STATS_KEY);
        stats = stored ? JSON.parse(stored) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    stats.dailyCheckInLastAttempt = getTodayDateString();
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
    const bouton = document.getElementById('mbt-button');
    bouton.dataset.state = 'o';
    bouton.textContent = '';
    IsItMix = 1;
    customplay = 0;
    const btnCP = document.getElementById('run_simulation');
    const btnCube = document.getElementById('run_simulationcube');
    if (btnCP) {
        btnCP.textContent = 'Play';
        btnCP.onclick = () => CheckerCubeMix();
        btnCP.disabled = false;
    }
    if (btnCube) {
        btnCube.textContent = 'Play';
        btnCube.onclick = () => CheckerCubeMix();
        btnCube.disabled = false;
    }
}
async function endDailyCheckIn() {
    dailyCheckInActive = false;
    const btnCP = document.getElementById('run_simulation');
    const btnCube = document.getElementById('run_simulationcube');
    if (btnCP) {
        btnCP.textContent = TextPlayRun;
        btnCP.onclick = () => CheckerCubeMix();
    }
    if (btnCube) {
        btnCube.textContent = TextPlayRun;
        btnCube.onclick = () => CheckerCubeMix();
    }
    const avg = dailyCheckInCollected > 0 ?
        dailyCheckInEquitySum / dailyCheckInCollected :
        0;
    restoreGameModes();
    let stats;
    try {
        const stored = localStorage.getItem(STATS_KEY);
        stats = stored ? JSON.parse(stored) : getInitialStats();
    } catch (e) {
        stats = getInitialStats();
    }
    if (!stats.dailyCheckInLogs) stats.dailyCheckInLogs = [];
    stats.dailyCheckInLogs.unshift({
        date: getTodayDateString(),
        avgEquityLoss: parseFloat(avg.toFixed(4))
    });
    stats.dailyCheckInLastAttempt = getTodayDateString();
    if (stats.dailyCheckInLogs.length > 3000) stats.dailyCheckInLogs.pop();
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
    const bouton = document.getElementById('mbt-button');
    bouton.dataset.state = 'o';
    bouton.textContent = '';
    showModal('helpModal', 'daily');
    displayDailyCheckIn();
}

function onDailyPuzzleSubmitted() {
    if (!dailyCheckInActive) return;
    if (IsItCube === 0) {
        document.getElementById('run_simulation').disabled = false;
    } else {
        document.getElementById('run_simulationcube').disabled = false;
    }
    if (dailyCheckInRemaining === 0) {
        const btnCP = document.getElementById('run_simulation');
        const btnCube = document.getElementById('run_simulationcube');
        if (btnCP) {
            btnCP.textContent = 'Finish';
            btnCP.onclick = () => endDailyCheckIn();
        }
        if (btnCube) {
            btnCube.textContent = 'Finish';
            btnCube.onclick = () => endDailyCheckIn();
        }
    }
}


// ################
// ### Prev/Next ###
// ################


function updateNavArrows() {
    if (!navContext) {
        const prevBtnCP = document.getElementById('nav-prev-cp');
        const nextBtnCP = document.getElementById('nav-next-cp');
        const prevBtnCube = document.getElementById('nav-prev-cube');
        const nextBtnCube = document.getElementById('nav-next-cube');
        if (prevBtnCP) prevBtnCP.style.display = 'none';
        if (nextBtnCP) nextBtnCP.style.display = 'none';
        if (prevBtnCube) prevBtnCube.style.display = 'none';
        if (nextBtnCube) nextBtnCube.style.display = 'none';
        const runEl = document.getElementById('run_anwser');
        const cubeEl = document.getElementById('cube_anwser');
        if (runEl) runEl.classList.remove('has-nav-arrows');
        if (cubeEl) cubeEl.classList.remove('has-nav-arrows');
        return;
    }
    const suffix = (navContext.kind === 'cube') ? 'cube' : 'cp';
    const prevBtn = document.getElementById('nav-prev-' + suffix);
    const nextBtn = document.getElementById('nav-next-' + suffix);
    const answerEl = (suffix === 'cube') ? document.getElementById('cube_anwser') : document.getElementById('run_anwser');
    let hasPrev, hasNext;
    if (navContext.source === 'blunder') {
        const freshList = buildBlunderNavList(navContext.kind);
        hasPrev = navContext.rank > 0;
        hasNext = navContext.rank < freshList.length - 1;
        if (freshList.length === 0) {
            hasPrev = false;
            hasNext = false;
        }
    } else {
        hasPrev = navContext.position > 0;
        hasNext = navContext.position < navContext.list.length - 1;
    }
    if (!hasPrev && !hasNext) {
        if (answerEl) answerEl.classList.remove('has-nav-arrows');
    } else if (answerEl) {
        answerEl.classList.add('has-nav-arrows');
    }
    if (prevBtn) prevBtn.style.display = hasPrev ? 'inline' : 'none';
    if (nextBtn) nextBtn.style.display = hasNext ? 'inline' : 'none';
}


function navigatePosition(direction) {
    if (!navContext) return;
    if (navContext.source === 'blunder') {
        const freshList = buildBlunderNavList(navContext.kind);
        const newRank = navContext.rank + direction;
        if (newRank < 0 || newRank >= freshList.length) return;
        const rawIdx = freshList[newRank];
        let stats;
        try {
            stats = JSON.parse(localStorage.getItem(STATS_KEY)) || getInitialStats();
        } catch (e) {
            stats = getInitialStats();
        }
        const logs = (navContext.kind === 'cp') ? stats.checkerBlunderLogs : stats.cubeBlunderLogs;
        const log = logs[rawIdx];
        const parts = log.split(" / ");
        const fakeBtn = document.createElement('button');
        fakeBtn.setAttribute('data-blunder-idx', rawIdx);
        if (navContext.kind === 'cp') {
            fakeBtn.setAttribute('data-pos', parts[0]);
            fakeBtn.setAttribute('data-dice', parts[1]);
            fakeBtn.setAttribute('data-type', parts[2]);
            fakeBtn.setAttribute('data-try', parts[3]);
            playBlunderCP(fakeBtn);
        } else {
            fakeBtn.setAttribute('data-pos', parts[0]);
            fakeBtn.setAttribute('data-match', parts[1]);
            fakeBtn.setAttribute('data-what', parts[2]);
            fakeBtn.setAttribute('data-try', parts[3]);
            fakeBtn.setAttribute('data-gnuscore', parts[4]);
            fakeBtn.setAttribute('data-myscore', parts[5]);
            fakeBtn.setAttribute('data-matchlen', parts[6]);
            playBlunderCube(fakeBtn);
        }
    } else {
        const newPosition = navContext.position + direction;
        if (newPosition < 0 || newPosition >= navContext.list.length) return;
        navContext.position = newPosition;
        const rawIdx = navContext.list[newPosition];
        playMyPosition(navContext.kind, rawIdx);
    }
    updateNavArrows();
}

function navigateMyPosPreview(direction) {
    if (!MYPOS_PREVIEW_NAV_ENABLED) return;
    if (!mbtPosPreviewNav) return;
    const newPosition = mbtPosPreviewNav.position + direction;
    if (newPosition < 0 || newPosition >= mbtPosPreviewNav.list.length) return;
    finalizeMyPosNoteBox(document.getElementById('mbt-alert-note-box'));
    mbtPosPreviewNav.position = newPosition;
    const kind = mbtPosPreviewNav.kind;
    const idx = mbtPosPreviewNav.list[newPosition];
    const p = parseMyPosLine(kind, loadMyPositions()[kind][idx]);
    if (!p) {
        updateMyPosPreviewNavArrows();
        return;
    }
    let gnubgId, infoText, cubeWhat;
    if (kind === 'cp') {
        gnubgId = p.matchId ? (p.posId + ":" + p.matchId) : p.posId;
        infoText = TextDice + " " + p.dice;
        cubeWhat = undefined;
    } else {
        gnubgId = p.posId + ":" + p.matchId;
        infoText = "GNUbg " + p.gnu + " - " + TextMe + " " + p.my + " [Match: " + p.len + "]";
        cubeWhat = p.what;
    }
    renderMyPosPreviewBoard(p.posId, cubeWhat);
    renderMyPosPreviewMessage(gnubgId, infoText, cubeWhat);
    if (MYPOS_NOTE_ENABLED) {
        const newNoteBox = buildMyPosNoteBoxFor(kind, idx);
        attachMyPosEditButton(newNoteBox);
    }
    updateMyPosPreviewNavArrows();
}

function updateMyPosPreviewNavArrows() {
    const prevBtn = document.getElementById('mbt-alert-nav-prev');
    const nextBtn = document.getElementById('mbt-alert-nav-next');
    if (!prevBtn || !nextBtn) return;
    if (!MYPOS_PREVIEW_NAV_ENABLED || !mbtPosPreviewNav) {
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'none';
        return;
    }
    const hasPrev = mbtPosPreviewNav.position > 0;
    const hasNext = mbtPosPreviewNav.position < mbtPosPreviewNav.list.length - 1;
    prevBtn.style.display = hasPrev ? 'block' : 'none';
    nextBtn.style.display = hasNext ? 'block' : 'none';
}
