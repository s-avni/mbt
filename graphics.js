/** * Basé sur le portage WASM de gnubg
 * Source originale : https://github.com/hwatheod/gnubg-web
 * Copyright (C) Jun 1, 2021  Theodore Hwa
 *
 * Modifications graphiques : AlwinM, 2025-2026
 * Ce programme est un logiciel libre : vous pouvez le redistribuer
 * et/ou le modifier selon les termes de la GNU General Public License
 * version 3, telle que publiée par la Free Software Foundation.
 */
checkerDiameter = 30;
gapBetweenCheckers = 5;
barLength = 40;
doublingCubeSize = 30;
doublingCubeOffset = 5;
dieSize = 30;
dieDotRadius = 3;
gapBetweenDice = 4;
maxCheckersShown = 5;
maxBarCheckersShown = 4;
const verticalMargin = 30;
resignFlagPoleLength = 36;
resignFlagSize = 20;
const textOffset = 18;
verticalGap = 50;
pointHeight = maxCheckersShown * checkerDiameter;
const BoardHeight = maxCheckersShown * checkerDiameter * 2 + verticalGap;
barLeftBoundary = checkerDiameter * 6 + gapBetweenCheckers * 7;
barRightBoundary = barLeftBoundary + barLength;
barCenter = (barLeftBoundary + barRightBoundary) / 2;
boardWidth = barRightBoundary + checkerDiameter * 6 + gapBetweenCheckers * 7;
boardHeight = maxCheckersShown * checkerDiameter * 2 + verticalGap;
const totalHeight = boardHeight + 2 * verticalMargin;
playerLeftDieStartPoint = (barRightBoundary + boardWidth - gapBetweenDice) / 2 - dieSize;
playerRightDieStartPoint = (barRightBoundary + boardWidth + gapBetweenDice) / 2;
opponentLeftDieStartPoint = (barLeftBoundary - gapBetweenDice) / 2 - dieSize;
opponentRightDieStartPoint = (barLeftBoundary + gapBetweenDice) / 2;
diceVerticalStartPoint = (boardHeight - dieSize) / 2 + verticalMargin;
playerColor = "#000000";
opponentColor = "#FFFFFF";

// *************
// BOARD STYLES
// *************
const boardLightPointColor = "#CCCCCC";
const boardDarkPointColor = "#666666";
const boardPatternColor = "#B4B4B4";
let boardStyle = 'classic';
const BOARD_STYLES = {
    classic: {
        available: true,
        drawPoints: drawPointsClassic
    },
    curved: {
        available: true,
        drawPoints: drawPointsCurved
    },
    triangle: {
        available: true,
        drawPoints: drawPointsTriangle
    },
    prism: {
        available: true,
        drawPoints: drawPointsPrism
    },
    lattice: {
        available: true,
        drawPoints: drawPointsLattice
    },
    square: {
        available: false
    }
};

function drawCheckers(ctx, numCheckers, pointStart, direction, flipYText) {
    if (numCheckers == 0) {
        return;
    }
    var checkerCenterVertical;
    if (direction == 1) {
        checkerCenterVertical = checkerDiameter / 2 + verticalMargin;
    } else {
        checkerCenterVertical = boardHeight - checkerDiameter / 2 + verticalMargin;
    }
    if (numCheckers > 0) {
        ctx.fillStyle = playerColor;
    } else {
        ctx.fillStyle = opponentColor;
    }
    for (var i = 0; i < Math.min(Math.abs(numCheckers), maxCheckersShown); i++) {
        const centerX = pointStart + checkerDiameter / 2;
        const centerY = checkerCenterVertical;
        const radius = checkerDiameter / 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = (numCheckers > 0) ? playerColor : opponentColor;
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.clip();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = (ctx.fillStyle === "#ffffff" || ctx.fillStyle === "#FFFFFF") ?
            "rgba(0,0,0,0.5)" :
            "rgba(255,255,255,0.5)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(centerX, centerY - radius * 0.1, radius, 0, 2 * Math.PI);
        ctx.fillStyle = (numCheckers > 0) ? playerColor : opponentColor;
        ctx.fill();
        ctx.restore();
        checkerCenterVertical += (direction * checkerDiameter);
    }
    if (Math.abs(numCheckers) > maxCheckersShown) {
        ctx.font = "14px sans-serif";
        ctx.fillStyle = "#666666";
        var text = Math.abs(numCheckers).toString();
        var textWidth = ctx.measureText(text).width;
        ctx.save();
        let centerX = pointStart + checkerDiameter / 2;
        let centerY = checkerCenterVertical - direction * checkerDiameter + 4;
        ctx.translate(centerX, centerY);
        if (isCounterClockwise) {
            ctx.scale(-1, 1);
        }
        if (flipYText) {
            ctx.scale(1, -1);
            ctx.textBaseline = "middle";
            ctx.fillText(text, -textWidth / 2, 5);
        } else {
            ctx.fillText(text, -textWidth / 2, 0);
        }
        ctx.restore();
    }
    ctx.fillStyle = "black";
}

function drawBarCheckers(ctx, numCheckers, direction, flipYText) {
    if (numCheckers == 0) {
        return;
    }
    if (numCheckers > 0) {
        ctx.fillStyle = playerColor;
    } else {
        ctx.fillStyle = opponentColor;
    }
    var checkerCenterVertical = boardHeight / 2 + direction * (gapBetweenCheckers + checkerDiameter / 2 + verticalMargin);
    for (var i = 0; i < Math.min(Math.abs(numCheckers), maxBarCheckersShown); i++) {
        const centerX = barCenter;
        const centerY = checkerCenterVertical;
        const radius = checkerDiameter / 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = (numCheckers > 0) ? playerColor : opponentColor;
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.clip();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = (ctx.fillStyle === "#ffffff" || ctx.fillStyle === "#FFFFFF") ?
            "rgba(0,0,0,0.5)" :
            "rgba(255,255,255,0.5)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(centerX, centerY - radius * 0.1, radius, 0, 2 * Math.PI);
        ctx.fillStyle = (numCheckers > 0) ? playerColor : opponentColor;
        ctx.fill();
        ctx.restore();
        checkerCenterVertical += (direction * checkerDiameter);
    }
    if (Math.abs(numCheckers) > maxBarCheckersShown) {
        ctx.font = "14px sans-serif";
        ctx.fillStyle = "black";
        var text = Math.abs(numCheckers).toString();
        var textWidth = ctx.measureText(text).width;
        if (direction == 1) {
            ctx.save();
            let centerX = barCenter;
            let centerY = checkerCenterVertical - direction * checkerDiameter + 2;
            ctx.translate(centerX, centerY);
            if (isCounterClockwise) {
                ctx.scale(-1, 1);
            }
            if (flipYText) {
                ctx.scale(1, -1);
                ctx.textBaseline = "middle";
                ctx.fillText(text, -textWidth / 2, -2);
            } else {
                ctx.fillText(text, -textWidth / 2, 0);
            }
            ctx.restore();
        } else {
            ctx.fillText(text, barCenter - textWidth / 2, checkerCenterVertical - direction * checkerDiameter + 2);
        }
    }
    ctx.fillStyle = "black";
}

function drawPointNumber(ctx, pointNumber, pointStart, direction) {
    const fontSize = 12;
    ctx.font = fontSize + "px sans-serif";
    ctx.fillStyle = "#666666";
    var text = pointNumber.toString();
    var textWidth = ctx.measureText(text).width;
    var centerX = pointStart + checkerDiameter / 2;
    var y;
    const baselineCorrection = 0;

    if (direction == 1) {
        y = verticalMargin / 2 + fontSize / 2 + baselineCorrection + 5;
    } else {
        y = boardHeight + verticalMargin + verticalMargin / 2 + fontSize / 2 + baselineCorrection - 8;
    }
    ctx.save();
    ctx.translate(centerX, y);
    if (isCounterClockwise) {
        ctx.scale(-1, 1);
    }
    ctx.fillText(text, -textWidth / 2, 0);
    ctx.restore();
}

function drawBoardPoints(ctx) {
    const styleDef = BOARD_STYLES[boardStyle];
    if (styleDef && styleDef.available) {
        styleDef.drawPoints(ctx);
    } else {
        BOARD_STYLES.classic.drawPoints(ctx);
    }
}

function drawPointsClassic(ctx) {
    var pointStart;
    for (var half = 0; half < 2; half++) {
        pointStart = (half === 0) ? gapBetweenCheckers : barRightBoundary + gapBetweenCheckers;
        for (var i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.moveTo(pointStart, verticalMargin + 1);
            ctx.lineTo(pointStart + checkerDiameter / 2, pointHeight + verticalMargin + 1);
            ctx.lineTo(pointStart + checkerDiameter, verticalMargin + 1);
            ctx.fillStyle = (i % 2 == 0) ? boardLightPointColor : boardDarkPointColor;
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(pointStart, boardHeight + verticalMargin - 1);
            ctx.lineTo(pointStart + checkerDiameter / 2, boardHeight - pointHeight + verticalMargin - 1);
            ctx.lineTo(pointStart + checkerDiameter, boardHeight + verticalMargin - 1);
            ctx.fillStyle = (i % 2 == 1) ? boardLightPointColor : boardDarkPointColor;
            ctx.fill();
            pointStart += (checkerDiameter + gapBetweenCheckers);
        }
    }
}
const curvedPointHeight = 168;
const curvedPointRadius = 16;
const curvedShadowHalfBase = 42;
const curvedShadowHeight = 126;
const curvedDiamondHalfWidth = 16;
const curvedDiamondHalfHeight = 48;

function curvedPointPath(ctx, centerX, baseY, direction, height, radius) {
    const arcCenterY = baseY + direction * radius;
    const apexY = baseY + direction * height;
    const theta = Math.asin(radius / Math.abs(apexY - arcCenterY));
    ctx.beginPath();
    ctx.moveTo(centerX, apexY);
    ctx.lineTo(centerX + radius * Math.cos(theta), arcCenterY + direction * radius * Math.sin(theta));
    if (direction === 1) {
        ctx.arc(centerX, arcCenterY, radius, theta, Math.PI - theta, true);
    } else {
        ctx.arc(centerX, arcCenterY, radius, -theta, Math.PI + theta, false);
    }
    ctx.closePath();
}

function drawPointsCurved(ctx) {
    const topBaseY = verticalMargin + 1;
    const bottomBaseY = boardHeight + verticalMargin - 1;
    const middleY = verticalMargin + boardHeight / 2;
    const columns = [];
    for (var half = 0; half < 2; half++) {
        var start = (half === 0) ? gapBetweenCheckers : barRightBoundary + gapBetweenCheckers;
        for (var i = 0; i < 6; i++) {
            columns.push({
                index: i,
                centerX: start + i * (checkerDiameter + gapBetweenCheckers) + checkerDiameter / 2
            });
        }
    }
    ctx.fillStyle = boardPatternColor;
    columns.forEach(function(col) {
        if (col.index !== 1 && col.index !== 4) return;
        const x = col.centerX;
        ctx.beginPath();
        ctx.moveTo(x - curvedShadowHalfBase, topBaseY);
        ctx.lineTo(x + curvedShadowHalfBase, topBaseY);
        ctx.lineTo(x, topBaseY + curvedShadowHeight);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - curvedShadowHalfBase, bottomBaseY);
        ctx.lineTo(x + curvedShadowHalfBase, bottomBaseY);
        ctx.lineTo(x, bottomBaseY - curvedShadowHeight);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x, middleY - curvedDiamondHalfHeight);
        ctx.lineTo(x + curvedDiamondHalfWidth, middleY);
        ctx.lineTo(x, middleY + curvedDiamondHalfHeight);
        ctx.lineTo(x - curvedDiamondHalfWidth, middleY);
        ctx.closePath();
        ctx.fill();
    });
    columns.forEach(function(col) {
        ctx.fillStyle = (col.index % 2 == 0) ? boardDarkPointColor : boardLightPointColor;
        curvedPointPath(ctx, col.centerX, topBaseY, 1, curvedPointHeight, curvedPointRadius);
        ctx.fill();
        ctx.fillStyle = (col.index % 2 == 0) ? boardLightPointColor : boardDarkPointColor;
        curvedPointPath(ctx, col.centerX, bottomBaseY, -1, curvedPointHeight, curvedPointRadius);
        ctx.fill();
    });
}

const boardBgColor = "#EAEAEA";
const boardTriangleColor = "#BFBFBF";
const triangleFacetShade = "rgba(0,0,0,0.14)";
const triangleOutlineWidth = 2.5;
const triangleApexGap = 3;

function drawPointsTriangle(ctx) {
    ctx.save();
    const topBaseY = verticalMargin + 1;
    const bottomBaseY = boardHeight + verticalMargin - 1;
    const middleY = verticalMargin + boardHeight / 2;
    const halfWidth = checkerDiameter / 2;
    const halfStarts = [gapBetweenCheckers, barRightBoundary + gapBetweenCheckers];
    ctx.fillStyle = boardTriangleColor;
    halfStarts.forEach(function(start) {
        const left = start;
        const right = start + 6 * (checkerDiameter + gapBetweenCheckers) - gapBetweenCheckers;
        const centerX = (left + right) / 2;
        ctx.beginPath();
        ctx.moveTo(left, topBaseY);
        ctx.lineTo(right, topBaseY);
        ctx.lineTo(centerX, middleY - triangleApexGap);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(left, bottomBaseY);
        ctx.lineTo(right, bottomBaseY);
        ctx.lineTo(centerX, middleY + triangleApexGap);
        ctx.closePath();
        ctx.fill();
    });
    halfStarts.forEach(function(start) {
        for (var i = 0; i < 6; i++) {
            const centerX = start + i * (checkerDiameter + gapBetweenCheckers) + halfWidth;
            [
                [topBaseY, 1, (i % 2 == 1)],
                [bottomBaseY, -1, (i % 2 == 0)]
            ].forEach(function(p) {
                const baseY = p[0],
                    direction = p[1],
                    isDark = p[2];
                const apexY = baseY + direction * pointHeight;
                ctx.beginPath();
                ctx.moveTo(centerX - halfWidth, baseY);
                ctx.lineTo(centerX + halfWidth, baseY);
                ctx.lineTo(centerX, apexY);
                ctx.closePath();
                ctx.fillStyle = isDark ? boardDarkPointColor : boardLightPointColor;
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(centerX, baseY);
                ctx.lineTo(centerX + halfWidth, baseY);
                ctx.lineTo(centerX, apexY);
                ctx.closePath();
                ctx.fillStyle = triangleFacetShade;
                ctx.fill();
            });
        }
    });
    ctx.restore();
}
const prismBandTones = [boardPatternColor, boardTriangleColor, boardLightPointColor, boardPatternColor, boardLightPointColor, boardTriangleColor, boardPatternColor];
const prismDrawOrder = [0, 6, 1, 5, 2, 4, 3];
const prismUnderlayDepth = 140;
const prismUnderlayMargin = 0.8;

function drawPointsPrism(ctx) {
    ctx.save();
    const pitch = checkerDiameter + gapBetweenCheckers;
    const halfPitch = pitch / 2;
    const topBaseY = verticalMargin + 1;
    const bottomBaseY = boardHeight + verticalMargin - 1;
    const middleY = verticalMargin + boardHeight / 2;
    const bandHalfWidth = halfPitch * (middleY - topBaseY) / pointHeight;
    const underlayHalfWidth = halfPitch * prismUnderlayDepth / pointHeight + prismUnderlayMargin;
    [gapBetweenCheckers, barRightBoundary + gapBetweenCheckers].forEach(function(start, halfIndex) {
        const left = start;
        const right = start + 6 * pitch;
        const clipLeft = (halfIndex === 0) ? 2 : barRightBoundary;
        const clipRight = (halfIndex === 0) ? barLeftBoundary : boardWidth - 2;
        ctx.save();
        ctx.beginPath();
        ctx.rect(clipLeft, 0, clipRight - clipLeft, boardHeight + 2 * verticalMargin);
        ctx.clip();
        prismDrawOrder.forEach(function(j) {
            const centerX = left + j * pitch;
            ctx.fillStyle = prismBandTones[j];
            ctx.beginPath();
            ctx.moveTo(centerX, topBaseY);
            ctx.lineTo(centerX + bandHalfWidth, middleY);
            ctx.lineTo(centerX, bottomBaseY);
            ctx.lineTo(centerX - bandHalfWidth, middleY);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(centerX, topBaseY);
            ctx.lineTo(centerX + underlayHalfWidth, topBaseY + prismUnderlayDepth);
            ctx.lineTo(centerX - underlayHalfWidth, topBaseY + prismUnderlayDepth);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(centerX, bottomBaseY);
            ctx.lineTo(centerX + underlayHalfWidth, bottomBaseY - prismUnderlayDepth);
            ctx.lineTo(centerX - underlayHalfWidth, bottomBaseY - prismUnderlayDepth);
            ctx.closePath();
            ctx.fill();
        });
        ctx.restore();
        for (var i = 0; i < 6; i++) {
            const centerX = left + i * pitch + halfPitch;
            ctx.fillStyle = (i % 2 == 0) ? boardDarkPointColor : boardBgColor;
            ctx.beginPath();
            ctx.moveTo(centerX - halfPitch, topBaseY);
            ctx.lineTo(centerX + halfPitch, topBaseY);
            ctx.lineTo(centerX, topBaseY + pointHeight);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = (i % 2 == 0) ? boardBgColor : boardDarkPointColor;
            ctx.beginPath();
            ctx.moveTo(centerX - halfPitch, bottomBaseY);
            ctx.lineTo(centerX + halfPitch, bottomBaseY);
            ctx.lineTo(centerX, bottomBaseY - pointHeight);
            ctx.closePath();
            ctx.fill();
        }
    });
    ctx.restore();
}

const latticeBandTones = [boardPatternColor, boardTriangleColor, boardLightPointColor, boardPatternColor, boardLightPointColor, boardTriangleColor, boardPatternColor];
const latticeDrawOrder = [0, 6, 1, 5, 2, 4, 3];
const latticeUnderlayDepth = 140;
const latticeUnderlayMargin = 3;

function drawPointsLattice(ctx) {
    ctx.save();
    const pitch = checkerDiameter + gapBetweenCheckers;
    const halfPitch = pitch / 2;
    const topBaseY = verticalMargin + 1;
    const bottomBaseY = boardHeight + verticalMargin - 1;
    const middleY = verticalMargin + boardHeight / 2;
    const bandHalfWidth = halfPitch * (middleY - topBaseY) / curvedPointHeight;
    const underlayHalfWidth = halfPitch * latticeUnderlayDepth / curvedPointHeight + latticeUnderlayMargin;
    [gapBetweenCheckers, barRightBoundary + gapBetweenCheckers].forEach(function(start, halfIndex) {
        const left = start;
        const right = start + 6 * pitch;
        const clipLeft = (halfIndex === 0) ? 2 : barRightBoundary;
        const clipRight = (halfIndex === 0) ? barLeftBoundary : boardWidth - 2;
        ctx.save();
        ctx.beginPath();
        ctx.rect(clipLeft, 0, clipRight - clipLeft, boardHeight + 2 * verticalMargin);
        ctx.clip();
        latticeDrawOrder.forEach(function(j) {
            const centerX = left + j * pitch;
            ctx.fillStyle = latticeBandTones[j];
            ctx.beginPath();
            ctx.moveTo(centerX, topBaseY);
            ctx.lineTo(centerX + bandHalfWidth, middleY);
            ctx.lineTo(centerX, bottomBaseY);
            ctx.lineTo(centerX - bandHalfWidth, middleY);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(centerX, topBaseY);
            ctx.lineTo(centerX + underlayHalfWidth, topBaseY + latticeUnderlayDepth);
            ctx.lineTo(centerX - underlayHalfWidth, topBaseY + latticeUnderlayDepth);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(centerX, bottomBaseY);
            ctx.lineTo(centerX + underlayHalfWidth, bottomBaseY - latticeUnderlayDepth);
            ctx.lineTo(centerX - underlayHalfWidth, bottomBaseY - latticeUnderlayDepth);
            ctx.closePath();
            ctx.fill();
        });
        ctx.restore();
        for (var i = 0; i < 6; i++) {
            const centerX = left + i * pitch + halfPitch;
            ctx.fillStyle = (i % 2 == 0) ? boardDarkPointColor : boardLightPointColor;
            curvedPointPath(ctx, centerX, topBaseY, 1, curvedPointHeight, curvedPointRadius);
            ctx.fill();
            ctx.fillStyle = (i % 2 == 0) ? boardLightPointColor : boardDarkPointColor;
            curvedPointPath(ctx, centerX, bottomBaseY, -1, curvedPointHeight, curvedPointRadius);
            ctx.fill();
        }
    });
    ctx.restore();
}

function drawBoard(backgroundOnly,
    board,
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
    resignationOffeblack,
    resignationValue) {
    var backgammonBoard = document.getElementById("backgammonBoard");
    const dpr = window.devicePixelRatio || 1;
    backgammonBoard.style.width = "95%";
    backgammonBoard.style.height = "auto";
    backgammonBoard.width = boardWidth * dpr;
    backgammonBoard.height = (boardHeight + 2 * verticalMargin) * dpr;
    const ctx = backgammonBoard.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = "#000000";
    ctx.fillStyle = "#000000";
    ctx.clearRect(0, 0, backgammonBoard.width, backgammonBoard.height);
    ctx.beginPath();
    ctx.rect(2, verticalMargin, boardWidth - 3, boardHeight);
    ctx.fillStyle = "#EAEAEA";
    ctx.fill();
    ctx.strokeStyle = "#000000";
    ctx.stroke();
    ctx.moveTo(barLeftBoundary, verticalMargin);
    ctx.lineTo(barLeftBoundary, boardHeight + verticalMargin);
    ctx.moveTo(barRightBoundary, verticalMargin);
    ctx.lineTo(barRightBoundary, boardHeight + verticalMargin);
    ctx.strokeStyle = "#000000";
    ctx.stroke();
    drawBoardPoints(ctx);
    var pointStart = gapBetweenCheckers;
    for (var i = 0; i < 6; i++) {
        if (!backgroundOnly) {
            drawCheckers(ctx, board[24 - i], pointStart, 1);
        }
        drawPointNumber(ctx, 24 - i, pointStart, 1);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    pointStart += (barLength + gapBetweenCheckers);
    for (var i = 0; i < 6; i++) {
        if (!backgroundOnly) {
            drawCheckers(ctx, board[18 - i], pointStart, 1);
        }
        drawPointNumber(ctx, 18 - i, pointStart, 1);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    var pointStart = gapBetweenCheckers;
    for (var i = 0; i < 6; i++) {
        if (!backgroundOnly) {
            drawCheckers(ctx, board[i + 1], pointStart, -1);
        }
        drawPointNumber(ctx, i + 1, pointStart, -1);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    pointStart += (barLength + gapBetweenCheckers);
    for (var i = 0; i < 6; i++) {
        if (!backgroundOnly) {
            drawCheckers(ctx, board[i + 7], pointStart, -1);
        }
        drawPointNumber(ctx, i + 7, pointStart, -1);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    drawBarCheckers(ctx, board[25], -1);
    drawBarCheckers(ctx, board[0], 1);
    if (dice1 > 0) {}
    if (!crawford) {}
    if (myPiecesOff > 0) {
        ctx.fillStyle = playerColor;
        var checkerOffHorizontal = boardWidth + doublingCubeOffset + doublingCubeSize / 2;
        var checkerOffVertical = boardHeight - doublingCubeSize - gapBetweenCheckers - checkerDiameter / 2;
        ctx.beginPath();
        ctx.arc(checkerOffHorizontal, checkerOffVertical, checkerDiameter / 2, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = "black";
        ctx.font = "14px sans-serif";
        ctx.fillText(myPiecesOff, checkerOffHorizontal - ctx.measureText(myPiecesOff).width / 2, checkerOffVertical + 4);
    }
    if (opponentPiecesOff > 0) {
        ctx.fillStyle = opponentColor;
        var checkerOffHorizontal = boardWidth + doublingCubeOffset + doublingCubeSize / 2;
        var checkerOffVertical = 2 + doublingCubeSize + gapBetweenCheckers + checkerDiameter / 2;
        ctx.beginPath();
        ctx.arc(checkerOffHorizontal, checkerOffVertical, checkerDiameter / 2, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = "black";
        ctx.font = "14px sans-serif";
        ctx.fillText(opponentPiecesOff, checkerOffHorizontal - ctx.measureText(opponentPiecesOff).width / 2, checkerOffVertical + 4);
    }
    if (resignationOffeblack) {
        var resignationFlagHorizontal;
        if (turn == 1) {
            resignationFlagHorizontal = barLeftBoundary / 2;
        } else {
            resignationFlagHorizontal = (barRightBoundary + boardWidth) / 2;
        }
        ctx.beginPath();
        ctx.strokeStyle = "black";
        ctx.moveTo(resignationFlagHorizontal, (boardHeight - resignFlagPoleLength) / 2);
        ctx.lineTo(resignationFlagHorizontal, (boardHeight + resignFlagPoleLength) / 2);
        ctx.stroke();
        ctx.strokeRect(resignationFlagHorizontal, (boardHeight - resignFlagPoleLength) / 2, resignFlagSize, resignFlagSize);
        ctx.fillStyle = "black";
        ctx.font = "14px sans-serif";
        ctx.fillText(resignationValue, resignationFlagHorizontal + resignFlagSize / 2 - ctx.measureText(resignationValue).width / 2, (boardHeight - resignFlagPoleLength + resignFlagSize) / 2 + 4);
    }
    var info = document.getElementById("info");
    info.innerHTML = "Score: " + myScore + "-" + opponentScore + (matchLength > 0 ? " Match to: " + matchLength : "") + (crawford ? " Crawford" : "");
    var instructions = document.getElementById("instructions");
    if (turn == 0) {
        instructions.innerHTML = "";
    } else {
        if (dice1 > 0) {
            instructions.innerHTML = "Enter your move below";
            document.getElementById("roll").disabled = true;
            document.getElementById("double").disabled = true;
            document.getElementById("accept").disabled = true;
            document.getElementById("reject").disabled = true;
            document.getElementById("beaver").disabled = true;
            document.getElementById("resign").disabled = false;
        } else if (wasDoubled) {
            instructions.innerHTML = "Accept or reject the double";
            document.getElementById("roll").disabled = true;
            document.getElementById("double").disabled = true;
            document.getElementById("accept").disabled = false;
            document.getElementById("reject").disabled = false;
            document.getElementById("beaver").disabled = (matchLength > 0);
            document.getElementById("resign").disabled = true;
        } else if (resignationOffeblack) {
            instructions.innerHTML = "Accept or reject the resignation";
            document.getElementById("roll").disabled = true;
            document.getElementById("double").disabled = true;
            document.getElementById("accept").disabled = false;
            document.getElementById("reject").disabled = false;
            document.getElementById("beaver").disabled = true;
            document.getElementById("resign").disabled = true;
        } else {
            instructions.innerHTML = "Roll or double";
            document.getElementById("roll").disabled = false;
            document.getElementById("double").disabled = false;
            document.getElementById("accept").disabled = true;
            document.getElementById("reject").disabled = true;
            document.getElementById("beaver").disabled = true;
            document.getElementById("resign").disabled = false;
        }
    }
}

function intermediatePoint(a, b, t) {
    return (1 - t) * a + b * t;
}

function drawDieCenterDot(ctx, dieStartPoint) {
    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(
        intermediatePoint(dieStartPoint, dieStartPoint + dieSize, 0.5),
        intermediatePoint(diceVerticalStartPoint, diceVerticalStartPoint + dieSize, 0.5),
        dieDotRadius, 0, 2 * Math.PI);
    ctx.fill();
}

function drawDieMainDiagonalDots(ctx, dieStartPoint) {
    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(
        intermediatePoint(dieStartPoint, dieStartPoint + dieSize, 0.25),
        intermediatePoint(diceVerticalStartPoint, diceVerticalStartPoint + dieSize, 0.25),
        dieDotRadius, 0, 2 * Math.PI);
    ctx.arc(
        intermediatePoint(dieStartPoint, dieStartPoint + dieSize, 0.75),
        intermediatePoint(diceVerticalStartPoint, diceVerticalStartPoint + dieSize, 0.75),
        dieDotRadius, 0, 2 * Math.PI);
    ctx.fill();
}

function drawDieAntiDiagonalDots(ctx, dieStartPoint) {
    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(
        intermediatePoint(dieStartPoint, dieStartPoint + dieSize, 0.75),
        intermediatePoint(diceVerticalStartPoint, diceVerticalStartPoint + dieSize, 0.25),
        dieDotRadius, 0, 2 * Math.PI);
    ctx.arc(
        intermediatePoint(dieStartPoint, dieStartPoint + dieSize, 0.25),
        intermediatePoint(diceVerticalStartPoint, diceVerticalStartPoint + dieSize, 0.75),
        dieDotRadius, 0, 2 * Math.PI);
    ctx.fill();
}

function drawDieMiddleDots(ctx, dieStartPoint) {
    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(
        intermediatePoint(dieStartPoint, dieStartPoint + dieSize, 0.25),
        intermediatePoint(diceVerticalStartPoint, diceVerticalStartPoint + dieSize, 0.5),
        dieDotRadius, 0, 2 * Math.PI);
    ctx.arc(
        intermediatePoint(dieStartPoint, dieStartPoint + dieSize, 0.75),
        intermediatePoint(diceVerticalStartPoint, diceVerticalStartPoint + dieSize, 0.5),
        dieDotRadius, 0, 2 * Math.PI);
    ctx.fill();
}

function drawDie(ctx, dieStartPoint, color, dieValue) {
    ctx.fillStyle = color;
    ctx.fillRect(dieStartPoint, diceVerticalStartPoint, dieSize, dieSize);
    switch (dieValue) {
        case 1:
            drawDieCenterDot(ctx, dieStartPoint);
            break;
        case 2:
            drawDieMainDiagonalDots(ctx, dieStartPoint);
            break;
        case 3:
            drawDieMainDiagonalDots(ctx, dieStartPoint);
            drawDieCenterDot(ctx, dieStartPoint);
            break;
        case 4:
            drawDieMainDiagonalDots(ctx, dieStartPoint);
            drawDieAntiDiagonalDots(ctx, dieStartPoint);
            break;
        case 5:
            drawDieMainDiagonalDots(ctx, dieStartPoint);
            drawDieAntiDiagonalDots(ctx, dieStartPoint);
            drawDieCenterDot(ctx, dieStartPoint);
            break;
        case 6:
            drawDieMainDiagonalDots(ctx, dieStartPoint);
            drawDieAntiDiagonalDots(ctx, dieStartPoint);
            drawDieMiddleDots(ctx, dieStartPoint);
            break;
        default:
            break;
    }
}

function drawDice(ctx, n1, n2, turn) {
    var color, leftDieStartPoint, rightDieStartPoint;
    if (turn == 1) {
        color = playerColor;
        leftDieStartPoint = playerLeftDieStartPoint;
        rightDieStartPoint = playerRightDieStartPoint;
    } else {
        color = opponentColor;
        leftDieStartPoint = opponentLeftDieStartPoint;
        rightDieStartPoint = opponentRightDieStartPoint;
    }
    drawDie(ctx, leftDieStartPoint, color, n1);
    drawDie(ctx, rightDieStartPoint, color, n2);
}
// Click
let remainingDice = [];
let originalDice = [];
let dieOrderSwapped = false;

function initDice(d1, d2) {
    if (d1 === d2) {
        remainingDice = [d1, d1, d1, d1];
    } else {
        remainingDice = [Math.max(d1, d2), Math.min(d1, d2)];
    }
    originalDice = [...remainingDice];
    dieOrderSwapped = false;
}

function getMoveDistance(from, to) {
    const valFrom = (from === 0 || from === 25) ? 25 : Number(from);
    const valTo = (to === 'off' || to === 0 || to === 25) ? 0 : Number(to);
    return valFrom - valTo;
}

function isPointBlocked(point, playerColor) {
    if (point < 1 || point > 24) return false;
    return (previewBoard[point] * playerColor < -1);
}

function isPointHittable(point, playerColor) {
    if (point < 1 || point > 24) return false;
    return (previewBoard[point] === -playerColor);
}

function useDieForDistance(distance, from, to) {
    if (remainingDice.length === 0) return false;
    const p = (lastTurnMBT === 1) ? 1 : -1;
    const valFrom = (from === 0 || from === 25) ? 25 : Number(from);
    let index = remainingDice.indexOf(distance);
    if (index !== -1) {
        remainingDice.splice(index, 1);
        return true;
    }
    const allEqual = remainingDice.every(d => d === remainingDice[0]);
    if (allEqual && remainingDice.length > 0) {
        const dieValue = remainingDice[0];
        if (distance % dieValue === 0) {
            const neededDice = distance / dieValue;
            if (neededDice <= remainingDice.length) {
                for (let step = 1; step < neededDice; step++) {
                    let intermediatePoint = valFrom - (step * dieValue);
                    if (intermediatePoint > 0 && (isPointBlocked(intermediatePoint, p) || isPointHittable(intermediatePoint, p))) {
                        return false;
                    }
                }
                remainingDice.splice(0, neededDice);
                return true;
            }
        }
    }
    if (to !== 'off' && remainingDice.length >= 2) {
        for (let i = 0; i < remainingDice.length; i++) {
            for (let j = 0; j < remainingDice.length; j++) {
                if (i === j) continue;
                if (remainingDice[i] + remainingDice[j] === distance) {
                    let firstDie = remainingDice[i];
                    let intermediatePoint = valFrom - firstDie;
                    if (intermediatePoint > 0 && !isPointBlocked(intermediatePoint, p)) {
                        if (!isPointHittable(intermediatePoint, p)) {
                            const firstIdx = i;
                            const secondIdx = j;
                            remainingDice.splice(Math.max(firstIdx, secondIdx), 1);
                            remainingDice.splice(Math.min(firstIdx, secondIdx), 1);
                            return true;
                        }
                    }
                }
            }
        }
    }
    if (to === 'off') {
        for (let i = 0; i < remainingDice.length; i++) {
            for (let j = 0; j < remainingDice.length; j++) {
                if (i === j) continue;
                if (remainingDice[i] + remainingDice[j] === distance) {
                    remainingDice.splice(Math.max(i, j), 1);
                    remainingDice.splice(Math.min(i, j), 1);
                    return true;
                }
            }
        }
        let biggerIndex = remainingDice.findIndex(d => d > distance);
        if (biggerIndex !== -1) {
            remainingDice.splice(biggerIndex, 1);
            return true;
        }
    }
    return false;
}
let highlightedPoint = null;
let keytouch = 0;
let moveDraft = {
    from: null,
    moves: []
};
const boardCanvas = document.getElementById("backgammonBoard");
// Glow
if (boardCanvas) {
    boardCanvas.addEventListener("pointerdown", onBoardClick, {
        passive: false
    });
    boardCanvas.addEventListener("touchstart", (e) => {
        if (e.target === boardCanvas) e.preventDefault();
    }, {
        passive: false
    });
}

function onBoardClick(e) {
    if (!boardReadyForInput) return;
    const rect = boardCanvas.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;
    const relativeX = clientX - rect.left;
    const relativeY = clientY - rect.top;
    const scaleX = boardWidth / rect.width;
    const scaleY = (boardHeight + 2 * verticalMargin) / rect.height;
    let x = relativeX * scaleX;
    let y = relativeY * scaleY;
    if (isCounterClockwise) {
        x = boardWidth - x;
    }
    const point = getPointFromCoordinates(x, y);
    if (point !== null) {
        if (typeof checkerMoveMode !== 'undefined' && checkerMoveMode === '1click') {
            handlePointSelectionOneClick(point);
        } else {
            handlePointSelection(point);
        }
    }
}

function getPointFromCoordinates(x, y) {
    if (y < verticalMargin || y > boardHeight + verticalMargin) {
        return 'off';
    }
    const isTop = y < (boardHeight / 2 + verticalMargin);
    if (x >= barLeftBoundary && x <= barRightBoundary) {
        return isTop ? 0 : 25;
    }
    const sectionWidth = checkerDiameter + gapBetweenCheckers;
    if (x < barLeftBoundary) {
        const index = Math.floor(x / sectionWidth);
        if (index < 0 || index > 5) return null;
        return isTop ? 24 - index : index + 1;
    }
    if (x > barRightBoundary) {
        const index = Math.floor(
            (x - barRightBoundary - gapBetweenCheckers) / sectionWidth
        );
        if (index < 0 || index > 5) return null;
        return isTop ? 18 - index : index + 7;
    }
    return null;
}

function canBearOff(p) {
    const c0 = previewBoard[0];
    const c25 = previewBoard[25];
    const onBar = (p === 1 && (c0 > 0 || c25 > 0)) || (p === -1 && (c0 < 0 || c25 < 0));
    if (onBar) return false;
    for (let pt = 7; pt <= 24; pt++) {
        if ((p === 1 && previewBoard[pt] > 0) || (p === -1 && previewBoard[pt] < 0)) return false;
    }
    return true;
}

function handlePointSelection(point) {
    const p = (lastTurnMBT === 1) ? 1 : -1;
    if (moveDraft.from === point) {
        moveDraft.from = null;
        highlightedPoint = null;
        drawBoardWithHighlight();
        return;
    }
    if (moveDraft.from === null) {
        if (point === 'off') return;
        let pieceCount = 0;
        if (point === 0 || point === 25) {
            const c0 = previewBoard[0];
            const c25 = previewBoard[25];
            if ((p === 1 && (c0 > 0 || c25 > 0)) || (p === -1 && (c0 < 0 || c25 < 0))) {
                pieceCount = p;
            }
        } else {
            pieceCount = previewBoard[point];
        }
        const isOwner = (p === 1 && pieceCount > 0) || (p === -1 && pieceCount < 0);
        if (!isOwner) return;
        moveDraft.from = point;
        highlightedPoint = point;
        drawBoardWithHighlight();
        return;
    }
    const from = moveDraft.from;
    const to = point;
    if (from === to) {
        moveDraft.from = null;
        highlightedPoint = null;
        drawBoardWithHighlight();
        return;
    }
    const valFrom = (from === 0 || from === 25) ? 25 : Number(from);
    let valTo;
    if (to === 'off' || to === 0 || to === 25) {
        valTo = 0;
    } else {
        valTo = Number(to);
    }
    if (valTo === 0 && !canBearOff(p)) {
        return;
    }
    if (valTo >= valFrom) {
        return;
    }
    if (to >= 1 && to <= 24) {
        if (previewBoard[to] * p < -1) {
            return;
        }
    }
    const distance = valFrom - valTo;
    if (!useDieForDistance(distance, from, to)) {
        return;
    }
    moveDraft.moves.push({
        from,
        to
    });
    moveDraft.from = null;
    highlightedPoint = null;
    keytouch = 1;
    updateCommandText();
    previewUserMove(from, to);
}

function getActiveDieValue() {
    if (remainingDice.length === 0) return null;
    if (remainingDice.length === 1) return remainingDice[0];
    const allEqual = remainingDice.every(d => d === remainingDice[0]);
    if (allEqual) return remainingDice[0];
    const sorted = [...remainingDice].sort((a, b) => b - a);
    return dieOrderSwapped ? sorted[sorted.length - 1] : sorted[0];
}

function toggleDieOrder() {
    if (typeof checkerMoveMode !== 'undefined' && checkerMoveMode !== '1click') return;
    if (typeof IsItPip !== 'undefined' && IsItPip === 1) return;
    if (typeof IsItCube !== 'undefined' && IsItCube === 1) return;
    if (moveDraft.moves.length !== 0) return;
    if (remainingDice.length < 2) return;
    const allEqual = remainingDice.every(d => d === remainingDice[0]);
    if (allEqual) return;
    dieOrderSwapped = !dieOrderSwapped;
    const d1 = originalDice[0];
    const d2 = originalDice[1];
    if (dieOrderSwapped) {
        updateDiceDisplay('.dice1', d2);
        updateDiceDisplay('.dice2', d1);
    } else {
        updateDiceDisplay('.dice1', d1);
        updateDiceDisplay('.dice2', d2);
    }
}

function getCandidateDieValues() {
    if (remainingDice.length === 0) return [];
    if (remainingDice.length === 1) return [remainingDice[0]];
    const allEqual = remainingDice.every(d => d === remainingDice[0]);
    if (allEqual) return [remainingDice[0]];
    const sorted = [...remainingDice].sort((a, b) => b - a);
    return dieOrderSwapped ? [sorted[sorted.length - 1], sorted[0]] : [sorted[0], sorted[sorted.length - 1]];
}

function handlePointSelectionOneClick(point) {
    if (point === 'off') return;
    if (moveDraft.from !== null) {
        handlePointSelection(point);
        return;
    }
    const p = (lastTurnMBT === 1) ? 1 : -1;
    let pieceCount = 0;
    if (point === 0 || point === 25) {
        const c0 = previewBoard[0];
        const c25 = previewBoard[25];
        if ((p === 1 && (c0 > 0 || c25 > 0)) || (p === -1 && (c0 < 0 || c25 < 0))) {
            pieceCount = p;
        }
    } else {
        pieceCount = previewBoard[point];
    }
    const isOwner = (p === 1 && pieceCount > 0) || (p === -1 && pieceCount < 0);
    if (!isOwner) return;
    const candidateDice = getCandidateDieValues();
    if (candidateDice.length === 0) return;
    const valFrom = (point === 0 || point === 25) ? 25 : Number(point);
    const movesBefore = moveDraft.moves.length;
    for (const dieValue of candidateDice) {
        const rawTo = valFrom - dieValue;
        const to = rawTo <= 0 ? 'off' : rawTo;
        handlePointSelection(point);
        handlePointSelection(to);
        if (moveDraft.moves.length !== movesBefore) {
            return;
        }
        moveDraft.from = null;
    }
    highlightedPoint = null;
    drawBoardWithHighlight();
}

function drawPreviewBoard(canvasId, board, flipYText) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = "95%";
    canvas.style.height = "auto";
    canvas.width = boardWidth * dpr;
    canvas.height = (boardHeight + 2 * verticalMargin) * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    ctx.rect(2, verticalMargin, boardWidth - 3, boardHeight);
    ctx.fillStyle = "#EAEAEA";
    ctx.fill();
    ctx.strokeStyle = "#000000";
    ctx.stroke();
    ctx.moveTo(barLeftBoundary, verticalMargin);
    ctx.lineTo(barLeftBoundary, boardHeight + verticalMargin);
    ctx.moveTo(barRightBoundary, verticalMargin);
    ctx.lineTo(barRightBoundary, boardHeight + verticalMargin);
    ctx.stroke();
    drawBoardPoints(ctx);
    var pointStart = gapBetweenCheckers;
    for (var i = 0; i < 6; i++) {
        drawCheckers(ctx, board[24 - i], pointStart, 1, flipYText);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    pointStart += (barLength + gapBetweenCheckers);
    for (var i = 0; i < 6; i++) {
        drawCheckers(ctx, board[18 - i], pointStart, 1, flipYText);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    pointStart = gapBetweenCheckers;
    for (var i = 0; i < 6; i++) {
        drawCheckers(ctx, board[i + 1], pointStart, -1, flipYText);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    pointStart += (barLength + gapBetweenCheckers);
    for (var i = 0; i < 6; i++) {
        drawCheckers(ctx, board[i + 7], pointStart, -1, flipYText);
        pointStart += (checkerDiameter + gapBetweenCheckers);
    }
    drawBarCheckers(ctx, board[25], -1, flipYText);
    drawBarCheckers(ctx, board[0], 1, flipYText);
}

function drawBoardWithHighlight() {
    drawBoard(
        false,
        previewBoard,
        lastMatchLengthMBT,
        lastMyScoreMBT,
        lastOpponentScoreMBT,
        lastTurnMBT,
        lastDice1MBT,
        lastDice2MBT,
        lastCubeValueMBT,
        lastIMayDoubleMBT,
        lastOpponentMayDoubleMBT,
        lastWasDoubledMBT,
        lastMyPiecesOffMBT,
        lastOpponentPiecesOffMBT,
        lastCrawfordMBT,
        false,
        0
    );
    if (highlightedPoint !== null && highlightedPoint !== 'off') {
        highlightPoint(highlightedPoint);
    }
    drawHintArrows();
}

function getCoordinatesFromPoint(point, depthOffset, isArrival) {
    if (!previewBoard) return null;
    depthOffset = depthOffset || 0;
    const count = Math.abs(previewBoard[point]);
    const isBarPoint = (point === 0 || point === 25);
    const displayCap = isBarPoint ? maxBarCheckersShown : maxCheckersShown;
    const displayCount = Math.min(count, displayCap);
    const numCheckers = isArrival ?
        Math.min(displayCount + depthOffset + 1, displayCap) :
        Math.max(1, displayCount - depthOffset);
    const sectionWidth = checkerDiameter + gapBetweenCheckers;
    let x = 0;
    let y = 0;
    let direction = 0;
    if (point === 0 || point === 25) {
        x = barCenter;
        direction = (point === 0) ? 1 : -1;
    } else if (point >= 19 && point <= 24) {
        x = gapBetweenCheckers + (24 - point) * sectionWidth + checkerDiameter / 2;
        direction = 1;
    } else if (point >= 13 && point <= 18) {
        x = barRightBoundary + gapBetweenCheckers + (18 - point) * sectionWidth + checkerDiameter / 2;
        direction = 1;
    } else if (point >= 1 && point <= 6) {
        x = gapBetweenCheckers + (point - 1) * sectionWidth + checkerDiameter / 2;
        direction = -1;
    } else if (point >= 7 && point <= 12) {
        x = barRightBoundary + gapBetweenCheckers + (point - 7) * sectionWidth + checkerDiameter / 2;
        direction = -1;
    }
    if (point === 0 || point === 25) {
        let startY = boardHeight / 2 + direction * (gapBetweenCheckers + checkerDiameter / 2 + verticalMargin);
        y = startY + direction * (Math.min(numCheckers, maxBarCheckersShown) - 1) * checkerDiameter;
        if (isCounterClockwise) {
            y = boardHeight + 2 / verticalMargin - y;
        } else {
            y = boardHeight + 2 / verticalMargin - y;
        }
    } else {
        if (direction === 1) {
            y = verticalMargin + checkerDiameter / 2 + (Math.min(numCheckers, maxCheckersShown) - 1) * checkerDiameter;
        } else {
            y = boardHeight + verticalMargin - checkerDiameter / 2 - (Math.min(numCheckers, maxCheckersShown) - 1) * checkerDiameter;
        }
    }
    return {
        x,
        y
    };
}

function highlightPoint(point) {
    if (!boardCanvas) return;
    const ctx = boardCanvas.getContext("2d");
    if (!ctx) return;
    const coords = getCoordinatesFromPoint(point);
    if (!coords) return;
    ctx.save();
    ctx.strokeStyle = playerColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(coords.x, coords.y, checkerDiameter / 2 + 4, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
}
// --- Fleches de coup ---
const hintArrowColor = "#888888";
let activeHintArrowMoves = null;

function drawArrowBetweenPoints(ctx, from, to, fromDepthOffset, toDepthOffset) {
    const start = getCoordinatesFromPoint(from, fromDepthOffset);
    if (!start) return;
    let end;
    if (to === 'OFF') {
        end = {
            x: 0,
            y: start.y
        };
    } else {
        end = getCoordinatesFromPoint(to, toDepthOffset, true);
    }
    if (!end) return;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) return;
    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    const curveOffset = Math.min(dist * 0.25, 40);
    const nx = -dy / dist;
    const ny = dx / dist;
    const ctrlX = midX + nx * curveOffset;
    const ctrlY = midY + ny * curveOffset;
    ctx.save();
    ctx.strokeStyle = hintArrowColor;
    ctx.fillStyle = hintArrowColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, end.x, end.y);
    ctx.stroke();
    const angle = Math.atan2(end.y - ctrlY, end.x - ctrlX);
    const headLen = 12;
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - headLen * Math.cos(angle - Math.PI / 6), end.y - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(end.x - headLen * Math.cos(angle + Math.PI / 6), end.y - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawHintArrows() {
    if (typeof IsItCube !== 'undefined' && IsItCube === 1) return;
    if (typeof IsItPip !== 'undefined' && IsItPip === 1) return;
    if (!activeHintArrowMoves || activeHintArrowMoves.length === 0) return;
    if (!boardCanvas) return;
    const ctx = boardCanvas.getContext("2d");
    if (!ctx) return;
    const fromUsageCount = {};
    const toUsageCount = {};
    activeHintArrowMoves.forEach(pair => {
        const fromUsageIndex = fromUsageCount[pair.from] || 0;
        fromUsageCount[pair.from] = fromUsageIndex + 1;
        let toUsageIndex = 0;
        if (pair.to !== 'OFF') {
            toUsageIndex = toUsageCount[pair.to] || 0;
            toUsageCount[pair.to] = toUsageIndex + 1;
        }
        drawArrowBetweenPoints(ctx, pair.from, pair.to, fromUsageIndex, toUsageIndex);
    });
}

function formatPoint(p) {
    if (p === 0) return "bar";
    if (p === 25) return "off";
    return p;
}

function updateCommandText() {
    const text = moveDraft.moves
        .map(m => `${formatPoint(m.from)}/${formatPoint(m.to)}`)
        .join(" ");
    const input = document.getElementById("command_text");
    if (input) {
        input.value = text;
    }
}
let baseBoard = null;
let previewBoard = null;
let isPreviewMode = false;
let frozenBoard = null;
let boardReadyForInput = false;

function cloneBoard(board) {
    return board.slice();
}

function applyMoveToPreview(move) {
    const from = move.from;
    const to = move.to;
    const p = (lastTurnMBT === 1) ? 1 : -1;
    if (!previewBoard) return;
    if (from === 0 || from === 25) {
        if (p === 1 && previewBoard[from] > 0) {
            previewBoard[from]--;
        } else if (p === -1 && previewBoard[from] < 0) {
            previewBoard[from]++;
        } else {
            const otherBar = (from === 0) ? 25 : 0;
            if (p === 1 && previewBoard[otherBar] > 0) {
                previewBoard[otherBar]--;
            } else if (p === -1 && previewBoard[otherBar] < 0) {
                previewBoard[otherBar]++;
            }
        }
    } else {
        previewBoard[from] -= p;
    }
    if (to >= 1 && to <= 24) {
        if (previewBoard[to] === -p) {
            previewBoard[to] = 0;
            const opponentBar = 0;
            previewBoard[opponentBar] += -p;
            previewBoard[to] = p;
        } else {
            previewBoard[to] += p;
        }
    }
}

function syncBoardFromGNU(boardFromGNU) {
    baseBoard = cloneBoard(boardFromGNU);
    if (!isPreviewMode) {
        frozenBoard = cloneBoard(boardFromGNU);
    }
    previewBoard = cloneBoard(boardFromGNU);
    isPreviewMode = false;
}

function resetPreviewBoard() {
    if (!frozenBoard) return;
    previewBoard = cloneBoard(frozenBoard);
    isPreviewMode = true;
    remainingDice = [...originalDice];
    drawBoard(
        false,
        previewBoard,
        lastMatchLengthMBT,
        lastMyScoreMBT,
        lastOpponentScoreMBT,
        lastTurnMBT,
        lastDice1MBT,
        lastDice2MBT,
        lastCubeValueMBT,
        lastIMayDoubleMBT,
        lastOpponentMayDoubleMBT,
        lastWasDoubledMBT,
        lastMyPiecesOffMBT,
        lastOpponentPiecesOffMBT,
        lastCrawfordMBT,
        false,
        0
    );
}

function previewUserMove(from, to) {
    if (!previewBoard) return;
    const player = (lastTurnMBT === 1) ? 1 : -1;
    applyMoveToPreview({
        from,
        to,
        player
    });
    isPreviewMode = true;
    drawBoard(
        false,
        previewBoard,
        lastMatchLengthMBT,
        lastMyScoreMBT,
        lastOpponentScoreMBT,
        lastTurnMBT,
        lastDice1MBT,
        lastDice2MBT,
        lastCubeValueMBT,
        lastIMayDoubleMBT,
        lastOpponentMayDoubleMBT,
        lastWasDoubledMBT,
        lastMyPiecesOffMBT,
        lastOpponentPiecesOffMBT,
        lastCrawfordMBT,
        false,
        0
    );
}
// syncho clavier / plateau
function syncPreviewFromCommandText() {
    if (!boardReadyForInput) return;
    const raw = document.getElementById('command_text')?.value ?? '';
    const moveRegex = /(\d+|bar)\s*\/\s*(\d+|off|bar)/gi;
    const parsedMoves = [];
    let match;
    while ((match = moveRegex.exec(raw)) !== null) {
        const fromRaw = match[1].toLowerCase();
        const toRaw = match[2].toLowerCase();
        const from = fromRaw === 'bar' ? (lastTurnMBT === 1 ? 0 : 25) : parseInt(fromRaw);
        const to = toRaw === 'off' ? 'off' : toRaw === 'bar' ? (lastTurnMBT === 1 ? 0 : 25) : parseInt(toRaw);
        parsedMoves.push({
            from,
            to
        });
    }
    resetPreviewBoard();
    moveDraft.moves = [];
    moveDraft.from = null;
    const p = (lastTurnMBT === 1) ? 1 : -1;
    for (const move of parsedMoves) {
        const from = move.from;
        const to = move.to;
        let pieceCount = 0;
        if (from === 0 || from === 25) {
            const c0 = previewBoard[0];
            const c25 = previewBoard[25];
            if ((p === 1 && (c0 > 0 || c25 > 0)) || (p === -1 && (c0 < 0 || c25 < 0))) {
                pieceCount = p;
            }
        } else {
            pieceCount = previewBoard[from];
        }
        const isOwner = (p === 1 && pieceCount > 0) || (p === -1 && pieceCount < 0);
        if (!isOwner) break;
        const valFrom = (from === 0 || from === 25) ? 25 : Number(from);
        const valTo = (to === 'off') ? 0 : (to === 0 || to === 25) ? 25 : Number(to);
        if (valTo >= valFrom) break;
        if (to >= 1 && to <= 24 && previewBoard[to] * p < -1) break;
        const distance = valFrom - valTo;
        if (!useDieForDistance(distance, from, to)) break;
        moveDraft.moves.push(move);
        previewUserMove(move.from, move.to);
    }
}
