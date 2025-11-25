import { Application, Graphics, Container, Text } from "pixi.js";
import { clipPoly, Point, subjectPoly, sutherlandHodgmanClip } from "./boolean";

(async () => {
  const app = new Application();
  await app.init({ background: "#1099bb", resizeTo: window });
  document.getElementById("pixi-container")!.appendChild(app.canvas);
  const clipPolyButton = document.getElementById("clip-polygon") as HTMLButtonElement;

  let intersectionPoints: Point[] = [];
  const gSubject = new Graphics();
  const gClip = new Graphics();
  const gResult = new Graphics();
  const labelContainer = new Container();
  const infoBox = new Container();
  app.stage.addChild(gSubject, gClip, gResult, labelContainer, infoBox);

  const infoBackground = new Graphics();
  infoBox.addChild(infoBackground);

  const infoText = new Text("", {
    fontFamily: "monospace",
    fontSize: 14,
    fill: 0xffffff,
    lineHeight: 20,
  });
  infoBox.addChild(infoText);

  clipPolyButton.addEventListener("click", () => {
    if (intersectionPoints.length < 1) {
      return;
    }

    const clipPoly = new Graphics();
    app.stage.addChild(clipPoly);

    // Enable interactivity for dragging
    clipPoly.interactive = true;
    clipPoly.cursor = "pointer";

    // Draw your polygon
    drawPolygon(clipPoly, intersectionPoints, {
      fill: true,
      color: 0xffa500,
      alpha: 0.5,
    });

    // Drag logic
    let dragging = false;
    let dragOffset = { x: 0, y: 0 };

    clipPoly
      .on("pointerdown", (event) => {
        dragging = true;
        const pos = event.data.getLocalPosition(clipPoly.parent!);
        dragOffset.x = pos.x - clipPoly.x;
        dragOffset.y = pos.y - clipPoly.y;
        clipPoly.alpha = 0.8; // optional: slight transparency while dragging
      })
      .on("pointerup", () => {
        dragging = false;
        clipPoly.alpha = 1;
      })
      .on("pointerupoutside", () => {
        dragging = false;
        clipPoly.alpha = 1;
      })
      .on("pointermove", (event) => {
        if (!dragging) return;
        const pos = event.data.getLocalPosition(clipPoly.parent!);
        clipPoly.x = pos.x - dragOffset.x;
        clipPoly.y = pos.y - dragOffset.y;
      });
  });


  const updateInfoBox = (intersection: Point[]) => {
    const margin = 20;
    const boxWidth = 260;
    const boxHeight = 380;
    infoBackground.clear();
    infoBackground.beginFill(0x000000, 0.55);
    infoBackground.drawRoundedRect(0, 0, boxWidth, boxHeight, 10);
    infoBackground.endFill();

    infoBox.x = app.screen.width - boxWidth - margin;
    infoBox.y = margin;

    const formatPoints = (arr: Point[]) =>
      arr
        .map((p, i) => `  [${i}] (${Math.round(p.x)}, ${Math.round(p.y)})`)
        .join("\n");

    infoText.text =
      `Subject Polygon:\n${formatPoints(subjectPoly)}\n\n` +
      `Clip Polygon:\n${formatPoints(clipPoly)}\n\n` +
      `Result Polygon:\n${formatPoints(intersection)}`;
    infoText.x = 15;
    infoText.y = 15;
  };

  const redrawAll = () => {
    gSubject.clear();
    gClip.clear();
    gResult.clear();
    labelContainer.removeChildren();

    drawPolygon(gSubject, subjectPoly, { fill: true, color: 0x2f80ed, alpha: 0.25 });
    drawPolygon(gClip, clipPoly, { fill: true, color: 0x0ac05b, alpha: 0.18 });

    const intersection = sutherlandHodgmanClip(subjectPoly, clipPoly);
    drawPolygon(gResult, intersection, { fill: true, color: 0xff5a5a, alpha: 0.6 });
    intersectionPoints = intersection;
    updateInfoBox(intersection);
  };

  redrawAll();

  let dragging = false;
  let draggingTarget: "subject" | "clip" | null = null;
  let lastPos = { x: 0, y: 0 };

  app.stage.eventMode = "static";
  app.stage.hitArea = app.screen;

  app.stage.on("pointerdown", (e) => {
    const pos = e.global;
    if (pointInPolygon(pos.x, pos.y, clipPoly)) {
      dragging = true;
      draggingTarget = "clip";
    } else if (pointInPolygon(pos.x, pos.y, subjectPoly)) {
      dragging = true;
      draggingTarget = "subject";
    }

    if (dragging) lastPos = { x: pos.x, y: pos.y };
  });

  app.stage.on("pointermove", (e) => {
    if (!dragging || !draggingTarget) return;
    const pos = e.global;
    const dx = pos.x - lastPos.x;
    const dy = pos.y - lastPos.y;

    const targetPoly = draggingTarget === "clip" ? clipPoly : subjectPoly;
    for (let p of targetPoly) {
      p.x += dx;
      p.y += dy;
    }

    lastPos = { x: pos.x, y: pos.y };
    redrawAll();
  });

  app.stage.on("pointerup", () => {
    dragging = false;
    draggingTarget = null;
  });

  app.stage.on("pointerupoutside", () => {
    dragging = false;
    draggingTarget = null;
  });


  // --- Resize handler ---
  window.addEventListener("resize", () => {
    app.resize();
    redrawAll();
  });
})();

// --- Utils ---
export function pointInPolygon(x: number, y: number, polygon: Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x,
      yi = polygon[i].y;
    const xj = polygon[j].x,
      yj = polygon[j].y;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function drawPolygon(
  graphics: Graphics,
  poly: Point[],
  { fill = false, color = 0xff0000, alpha = 0.5, line = true } = {}
) {
  if (!poly || poly.length === 0) return;
  graphics.clear();
  if (line) graphics.lineStyle(2, color, 1);
  if (fill) graphics.beginFill(color, alpha);
  graphics.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) graphics.lineTo(poly[i].x, poly[i].y);
  graphics.closePath();
  if (fill) graphics.endFill();
}
