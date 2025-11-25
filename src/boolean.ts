export type Point = { x: number; y: number };

export const subjectPoly: Point[] = [
    { x: 150, y: 20 },//top-left
    { x: 150, y: 200 },//bottom-left
    { x: 340, y: 200 },//bottom-right
    { x: 340, y: 20 },//top-right
];

export const clipPoly: Point[] = [
    { x: 212, y: 89 }, //top-left
    { x: 212, y: 269 }, //bottom-left
    { x: 402, y: 269 }, //bottom-right
    { x: 402, y: 89 },  //top-right
];

function segmentIntersection(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
    const dx1 = p2.x - p1.x, dy1 = p2.y - p1.y;
    const dx2 = p4.x - p3.x, dy2 = p4.y - p3.y;
    const denom = dx1 * dy2 - dy1 * dx2;

    if (Math.abs(denom) < 1e-12) return null; // parallel

    const dx3 = p3.x - p1.x, dy3 = p3.y - p1.y;
    const t = (dx3 * dy2 - dy3 * dx2) / denom;
    // const u = (dx3 * dy1 - dy3 * dx1) / denom; // <-- WE DON'T NEED U

    // Allow tiny epsilon tolerance
    const eps = 1e-9;
    
    // The BUG was here: you were checking 'u' as well.
    // We ONLY care if the intersection is on the subject segment (p1-p2).
    if (t >= -eps && t <= 1 + eps) { 
        
        // Also, the clamping logic is unnecessary and removed.
        // The 't' parameter gives the exact intersection point.
        const ix = p1.x + t * dx1;
        const iy = p1.y + t * dy1;
        return { x: ix, y: iy };
    }
    
    return null;
}


function isInside(pt: Point, edgeA: Point, edgeB: Point): boolean {
    const cross =
        (edgeB.x - edgeA.x) * (pt.y - edgeA.y) -
        (edgeB.y - edgeA.y) * (pt.x - edgeA.x);
    return cross <= 0; // CW clip polygon
}

export function sutherlandHodgmanClip(subject: Point[], clip: Point[]): Point[] {
    let output: Point[] = subject.slice();

    for (let i = 0; i < clip.length; i++) {
        const input = output.slice();
        output = [];
        const A = clip[i];
        const B = clip[(i + 1) % clip.length];
        let S = input[input.length - 1];

        for (let j = 0; j < input.length; j++) {
            const E = input[j];
            const S_inside = isInside(S, A, B);
            const E_inside = isInside(E, A, B);

            if (S_inside && E_inside) {
                output.push(E);
            } else if (S_inside && !E_inside) {
                const ip = segmentIntersection(S, E, A, B);
                if (ip) output.push(ip);
            } else if (!S_inside && E_inside) {
                const ip = segmentIntersection(S, E, A, B);
                if (ip) output.push(ip);
                output.push(E);
            }
            S = E;
        }
    }

    return output;
}
