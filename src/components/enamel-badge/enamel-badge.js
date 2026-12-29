/*!
ReactDrops Component License 1.0

Copyright (c) 2026 ReactDrops

1. Scope and definitions

This license applies to ReactDrops software and associated documentation that
expressly carry this license or are distributed under a LICENSE file containing
it (the "Software"). "Licensor" means the copyright holder granting rights in
the Software, and only to the extent that holder has authority to grant them.
"You" means the individual or entity exercising these rights.

An "End Product" is a website, application, service, or other finished project
whose primary purpose is something other than providing reusable components,
source code, templates, or development assets to others.

2. Permitted uses

Subject to this license, Licensor grants You a worldwide, non-exclusive,
royalty-free license to use, copy, modify, and incorporate the Software into
unlimited personal, internal, and commercial End Products. You may charge for
End Products, subscriptions, development services, and work for clients.

You may distribute the Software as an integrated part of an End Product,
including in browser-delivered JavaScript. You may provide End Product source
code to a client, and share the Software with employees and contractors who
need it to develop or maintain End Products. Those recipients may use the
Software for those purposes subject to this license. This permission does not
authorize them to redistribute the Software as a reusable development asset.

3. Restricted redistribution

Unless You obtain separate written permission from Licensor, You may not sell,
sublicense, publish, share, or otherwise redistribute the Software, or a
substantial portion of it, whether unchanged or modified:

(a) as a standalone component, component library, UI kit, source-code bundle,
    registry, or other collection of reusable development assets;
(b) as part of a theme, template, starter project, or similar product offered
    to multiple recipients for reuse in their own projects; or
(c) through a builder or generation service that offers the Software as
    reusable blocks or source-code exports for others' projects.

These restrictions apply to paid and free redistribution. Renaming, restyling,
repackaging, translating, or modifying the Software does not remove them.
Building separate finished websites or applications for multiple clients is
permitted; offering a reusable template or kit containing the Software is not.

Public source-code hosting by Licensor is not permission to republish the
Software under another license. This license does not override any separate
rights granted directly by Licensor or applicable code-hosting terms.

4. Notices and ownership

Retain this license and applicable copyright and third-party notices in source
copies of the Software and permitted source distributions. No visible credit
or ReactDrops logo is required in an End Product's user interface.

Licensor retains ownership of its Software. You retain rights in Your own
contributions, subject to the license for any incorporated Software. No rights
to trademarks, trade names, or logos are granted by this license.

5. Third-party materials and separate grants

Dependencies, fonts, images, videos, and other third-party materials remain
subject to their respective licenses. Separately identified third-party code
is licensed under its stated terms, and these restrictions do not limit rights
granted by its copyright holders. Retain all required third-party notices.
Demo media are not licensed by this document; obtain Your own permission or
replace them with media You are entitled to use.

This license does not revoke rights granted under other valid licenses. It does
not assert ownership of third-party work or grant rights Licensor lacks.

6. Termination

The permissions granted here continue unless terminated for a material breach.
If You fail to cure a material breach within 30 days after receiving written
notice from Licensor, Your permissions terminate. On termination, cease uses
and distributions requiring this license. Rights under independently granted
licenses and rights that applicable law does not allow to be restricted remain
unaffected. Sections 3 through 7 survive termination.

7. Disclaimer

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE, TITLE, AND NON-INFRINGEMENT. TO THE MAXIMUM EXTENT
PERMITTED BY APPLICABLE LAW, LICENSOR AND CONTRIBUTORS SHALL NOT BE LIABLE FOR
ANY CLAIM, DAMAGES, OR OTHER LIABILITY, WHETHER IN CONTRACT, TORT, OR OTHERWISE,
ARISING FROM, OUT OF, OR IN CONNECTION WITH THE SOFTWARE OR ITS USE.

This license does not limit rights or exceptions that applicable law makes
non-waivable. No other permissions are granted by implication.
*/
'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { badgeCamera, drawTiles, uploadBadge } from './enamel-studio';
import { forwardRef, useEffect, useRef, useState } from 'react';
import { bakeBadge, metals, pinRadius, clamp, prepareLogo, readLogo, } from './enamel-material';
export const enamelBadgeDefaults = {
    variant: 'enamel',
    mode: '3d',
    background: 'auto',
    finish: 'gold',
    backing: '#101012',
    padding: 0,
    rim: 1.8,
    seams: true,
    gloss: 0.8,
    rotation: 0,
    depth: 8,
    tilt: 18.25,
    yaw: -19.2,
    pinBack: true,
    interactive: true,
    dragMode: 'orbit',
    shadow: false,
};
// Only idle textures count toward the cache. A mounted badge takes exclusive
// ownership, so eviction can never dispose another badge's active renderer.
function textureCache(limit) {
    const idle = new Map();
    let bytes = 0;
    function take(key) {
        const renderer = idle.get(key);
        if (renderer) {
            bytes -= renderer.bytes;
            idle.delete(key);
        }
        return renderer;
    }
    function store(key, renderer) {
        if (renderer.bytes > limit) {
            renderer.dispose();
            return;
        }
        take(key)?.dispose();
        idle.set(key, renderer);
        bytes += renderer.bytes;
        while (bytes > limit)
            take(idle.keys().next().value).dispose();
    }
    function clear() {
        for (const renderer of idle.values())
            renderer.dispose();
        idle.clear();
        bytes = 0;
    }
    return { take, store, clear };
}
/** Share between badges with stable URLs. Uploaded and changing images can omit it. */
export function useEnamelBadgeCache(maxBytes = 128 * 1024 * 1024) {
    const cache = useRef(null);
    useEffect(() => {
        cache.current = textureCache(Number.isFinite(maxBytes) ? Math.max(0, maxBytes) : 0);
        return () => {
            cache.current?.clear();
            cache.current = null;
        };
    }, [maxBytes]);
    return cache;
}
let nextId = 0;
const workers = new Map();
function releaseSurfaces(badge) {
    if (!badge)
        return;
    if ('close' in badge.face)
        badge.face.close();
    if ('close' in badge.edge)
        badge.edge.close();
}
// Preparing a distance field is CPU-bound. Share a small pool across mounted
// badges, reserving capacity for the UI and bounding temporary image buffers.
function acquireWorker(id, done) {
    const limit = Math.max(1, Math.min(3, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
    let selected;
    for (const [worker, badges] of workers) {
        if (badges.has(id))
            return worker;
        if (!selected || badges.size < workers.get(selected).size)
            selected = worker;
    }
    if (!selected || workers.size < limit) {
        const worker = new Worker(new URL('./enamel-worker.js', import.meta.url), { type: 'module' });
        const badges = new Map();
        worker.onmessage = ({ data }) => badges.get(data.id)?.(data.result);
        worker.onerror = worker.onmessageerror = () => {
            for (const callback of [...badges.values()])
                callback();
        };
        workers.set(worker, badges);
        selected = worker;
    }
    workers.get(selected).set(id, done);
    return selected;
}
function releaseWorker(id) {
    for (const [worker, badges] of workers) {
        if (!badges.delete(id))
            continue;
        if (!badges.size) {
            worker.terminate();
            workers.delete(worker);
        }
        return;
    }
}
// Canvas fallback uses the same rear plane and mounting point as the studio.
// Paint parallel slices in depth order so the post is visible even edge-on.
function projectClutch(ctx, camera, badge, settings) {
    const { a, b, c, d, dx, dy, det, sy, cp, sp, pixel } = camera;
    const { mount, unit } = badge;
    const radius = pinRadius(mount, unit, (clamp(settings.rim, 4, 0.4) + clamp(settings.padding, 14)) * unit);
    const steps = Math.min(96, Math.max(24, Math.ceil((1.5 * radius) / pixel)));
    const metal = metals[settings.finish];
    const tint = (light) => 'rgb(' + metal.map((v) => Math.round(v * light)).join(',') + ')';
    const finish = ctx.createLinearGradient(0, -1, 0, 1);
    [175, 340, 130, 85, 265, 162].forEach((light, i) => finish.addColorStop(i / 5, tint(light)));
    ctx.save();
    ctx.translate(a * mount.x + c * mount.y - dx / 2, b * mount.x + d * mount.y - dy / 2);
    ctx.scale(radius, radius);
    const k = (det < 0 ? -1 : 1) * Math.max(0, 1.6 / steps - Math.abs(det));
    const oval = (x, w, h) => {
        ctx.beginPath();
        ctx.ellipse(x, 0, w, h, 0, 0, Math.PI * 2);
        ctx.fill();
    };
    for (let i = 0; i <= steps; i++) {
        const z = (1.5 * (det < 0 ? i : steps - i)) / steps;
        ctx.save();
        ctx.transform(a + k * d, b - k * c, c - k * b, d + k * a, -sy * cp * z, sp * z);
        ctx.fillStyle = finish;
        if (z < 0.09)
            oval(0, 0.34, 0.34);
        else if (z < 0.23)
            oval(0, 0.09, 0.09);
        else if (z < 0.35) {
            oval(0, 1, 1);
            ctx.fillStyle = tint(147);
            oval(0, 0.89, 0.89);
        }
        else {
            if (z < 0.51)
                oval(0, 0.2, 0.2);
            if (z > 0.42 && z < 1.1) {
                const t = (z - 0.42) / 0.68;
                const x = 0.15 + 0.49 * t;
                for (const sign of [-1, 1])
                    oval(sign * x, 0.066, 0.17 + 0.14 * t);
            }
            // Opposite sections of the arch meet above the spring leaves.
            const y = 0.9 * Math.sqrt(Math.max(0, 1 - ((z - 0.3) / 1.2) ** 2));
            const flare = clamp((y - 0.44) / 0.46);
            const w = 0.1 + 0.51 * flare ** 2;
            const h = 0.08 + 0.18 * flare ** 2;
            ctx.fillStyle = tint(167 + 90 * Math.sin(z * 5.2));
            for (const sign of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(0, sign * (y - 0.15 * flare ** 2), w, h, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            if (y < 0.4)
                oval(0, 0.1, y + 0.06);
        }
        ctx.restore();
    }
    ctx.restore();
}
// Orthographic projection of a solid extrusion. Each cross section shares
// the same cached mask. Only its projected origin changes with z.
function project(canvas, badge, settings) {
    const ctx = canvas.getContext('2d');
    const { face, edge, unit } = badge;
    const { width: w, height: h } = face;
    const camera = badgeCamera(canvas, settings, w, h, unit, badge.diameter);
    const { dx, dy, pixel, det, sy, sp, cp } = camera;
    const { a, b, c, d } = camera;
    const facing = det < 0 ? -1 : 1;
    // Give projected slices a minimum thickness only in Canvas 2D, where
    // a singular transform at exactly 90 degrees would draw nothing.
    const k = facing * Math.max(0, 0.012 - Math.abs(det));
    const scale = 1 / pixel;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    const showPin = settings.mode === '3d' && settings.pinBack;
    if (showPin && det >= 0)
        projectClutch(ctx, camera, badge, settings);
    const steps = Math.min(96, Math.ceil(Math.hypot(dx, dy) * scale));
    for (let i = steps; i >= 0; i--) {
        const offset = facing * (0.5 - (steps ? i / steps : 0));
        ctx.save();
        ctx.transform(a + k * d, b - k * c, c - k * b, d + k * a, offset * dx, offset * dy);
        if (i > 0)
            ctx.globalAlpha = i === steps ? 1 : 0.74;
        ctx.drawImage(i || det < 0 ? edge : face, -w / 2, -h / 2);
        ctx.restore();
    }
    if (showPin && det < 0)
        projectClutch(ctx, camera, badge, settings);
    ctx.restore();
    if (settings.mode === '2d' || settings.variant === 'original' || !settings.gloss)
        return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const start = width * (0.5 + sy * cp * 0.6 - sp * 0.2);
    const light = ctx.createLinearGradient(start - width * 0.27, 0, start + width * 0.23, height * 0.25);
    light.addColorStop(0, '#ffffff00');
    light.addColorStop(0.45, '#ffffff1a');
    light.addColorStop(0.51, '#ffffff2a');
    light.addColorStop(0.58, '#ffffff0e');
    light.addColorStop(1, '#ffffff00');
    ctx.globalAlpha = clamp(settings.gloss);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
}
function wrapAngle(angle) {
    return angle - 360 * Math.floor((angle + 180) / 360);
}
let scheduled = new Set();
let frameId = 0;
function drawFrame(time) {
    frameId = 0;
    const callbacks = scheduled;
    scheduled = new Set();
    const batch = [];
    const ready = [];
    for (const draw of callbacks) {
        const firstPaint = draw(time, batch);
        if (firstPaint)
            ready.push(firstPaint);
    }
    drawTiles(batch);
    // onReady may synchronously read or export any canvas in this batch.
    for (const notify of ready)
        notify();
}
export const EnamelBadge = forwardRef(function EnamelBadge({ logo, alt = '', cache, className, style, onLogoError, onReady, onViewChange, ...props }, ref) {
    const options = { ...enamelBadgeDefaults, ...props };
    const wrapper = useRef(null);
    const settings = useRef(options);
    const error = useRef(onLogoError);
    const ready = useRef(onReady);
    const viewChange = useRef(onViewChange);
    const refresh = useRef(() => { });
    const [failed, setFailed] = useState();
    useEffect(() => {
        error.current = onLogoError;
        ready.current = onReady;
        viewChange.current = onViewChange;
        const previous = settings.current;
        const changed = Object.keys(options).some((key) => settings.current[key] !== options[key]);
        settings.current = options;
        if (changed)
            refresh.current(previous);
    });
    useEffect(() => {
        const host = wrapper.current;
        const canvas = host.querySelector('canvas');
        const image = new Image();
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let active = true, visible = false, loaded = false;
        let source;
        let gpu;
        let textureKey = '';
        function releaseRenderer() {
            if (gpu && textureKey && cache?.current)
                cache.current.store(textureKey, gpu);
            else
                gpu?.dispose();
            gpu = undefined;
            textureKey = '';
        }
        function install(result) {
            releaseSurfaces(baked);
            baked = undefined;
            try {
                gpu = uploadBadge(result);
            }
            catch {
                // WebGL can be unavailable under browser privacy or hardware limits.
            }
            source = gpu ? undefined : result;
        }
        let baked;
        const id = ++nextId;
        let busy = false;
        let rendered = false;
        let workerEnabled = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined';
        function receive(result) {
            busy = false;
            if (!result) {
                releaseWorker(id);
                workerEnabled = false;
                sourceResolution = 0;
                materialKey = '';
            }
            else {
                install(result);
            }
            schedule();
        }
        let requestedResolution = 0;
        let sourceResolution = 0;
        let sourceBackground;
        let materialKey = '';
        let { yaw, tilt, rotation } = settings.current;
        let yawOffset = 0;
        let preview;
        let drag;
        function view() {
            return { ...settings.current, yaw: yaw + yawOffset, tilt, rotation };
        }
        function setYawOffset(degrees) {
            if (!active || drag || settings.current.mode !== '3d' || motion.matches)
                return;
            if (!Number.isFinite(degrees) || yawOffset === degrees)
                return;
            yawOffset = degrees;
            schedule();
        }
        let width = 0, height = 0;
        function fail() {
            loaded = false;
            if (!active)
                return;
            setFailed(logo);
            error.current?.();
        }
        function schedule() {
            if (!active || !visible || document.hidden || !width || !height)
                return;
            if (!frameId)
                frameId = requestAnimationFrame(drawFrame);
            scheduled.add(draw);
        }
        function capture(longEdge = 2048) {
            const output = document.createElement('canvas');
            const scale = clamp(longEdge, 2048, 1) / Math.max(canvas.width, canvas.height);
            output.width = Math.max(1, Math.round(canvas.width * scale));
            output.height = Math.max(1, Math.round(canvas.height * scale));
            if (active && gpu?.draw(output, view(), true))
                return output;
            if (active && baked)
                project(output, baked, view());
            else
                output.getContext('2d').drawImage(canvas, 0, 0, output.width, output.height);
            return output;
        }
        function draw(time, batch) {
            if (!active || !visible || document.hidden || busy || !width || !height)
                return;
            const s = view();
            const resolution = workerEnabled ? requestedResolution : Math.min(requestedResolution, 896);
            if (resolution !== sourceResolution || sourceBackground !== s.background) {
                try {
                    releaseRenderer();
                    sourceResolution = resolution;
                    sourceBackground = s.background;
                    if (cache?.current) {
                        textureKey = resolution + ':' + s.background + ':' + logo;
                        gpu = cache.current.take(textureKey);
                    }
                    if (gpu) {
                        source = undefined;
                        releaseSurfaces(baked);
                        baked = undefined;
                    }
                    else {
                        if (!loaded) {
                            sourceResolution = 0;
                            if (!image.src)
                                image.src = logo;
                            return;
                        }
                        const pixels = readLogo(image, resolution);
                        if (workerEnabled) {
                            try {
                                const worker = acquireWorker(id, receive);
                                const job = { id, pixels, background: s.background };
                                worker.postMessage(job, [pixels.data.buffer]);
                                busy = true;
                                return;
                            }
                            catch {
                                receive();
                                return;
                            }
                        }
                        install(prepareLogo(pixels, s.background));
                    }
                }
                catch {
                    fail();
                    return;
                }
            }
            if (source) {
                const nextMaterial = [
                    s.variant,
                    s.finish,
                    s.backing,
                    s.padding,
                    s.rim,
                    s.seams,
                    s.gloss,
                ].join(':');
                if (!baked || materialKey !== nextMaterial) {
                    releaseSurfaces(baked);
                    baked = bakeBadge(source, s);
                    materialKey = nextMaterial;
                }
            }
            if (canvas.width !== width)
                canvas.width = width;
            if (canvas.height !== height)
                canvas.height = height;
            if (preview) {
                // Follow the pointer on display frames, taking the shortest path
                // across ±180°. The final pose used by capture stays exact.
                const dt = clamp(time - preview.time, 64, 4);
                const follow = 1 - Math.exp(-dt / 18);
                const dyaw = wrapAngle(yaw - preview.yaw);
                const dtilt = wrapAngle(tilt - preview.tilt);
                const dspin = wrapAngle(rotation - preview.rotation);
                if (Math.max(Math.abs(dyaw), Math.abs(dtilt), Math.abs(dspin)) > 0.08) {
                    s.yaw = preview.yaw += dyaw * follow;
                    s.tilt = preview.tilt += dtilt * follow;
                    s.rotation = preview.rotation += dspin * follow;
                    preview.time = time;
                    schedule();
                }
                else
                    preview = undefined;
            }
            if (gpu) {
                if (!gpu.draw(canvas, s, !yawOffset && !preview && !drag?.moved, batch)) {
                    textureKey = '';
                    sourceResolution = 0;
                    schedule();
                    return;
                }
            }
            else if (baked)
                project(canvas, baked, s);
            if (!rendered)
                return firstPaint;
        }
        function firstPaint() {
            if (!active)
                return;
            rendered = true;
            updateInteraction();
            ready.current?.(canvas, capture, setYawOffset);
        }
        function canDrag() {
            return (rendered &&
                settings.current.interactive &&
                settings.current.mode === '3d' &&
                !motion.matches);
        }
        function updateInteraction() {
            const enabled = canDrag();
            canvas.style.cursor = enabled ? (drag ? 'grabbing' : 'grab') : '';
            canvas.style.touchAction = enabled ? 'none' : '';
            canvas.style.userSelect = enabled ? 'none' : '';
        }
        function start(e) {
            if (drag || e.button !== 0 || !e.isPrimary || !canDrag())
                return;
            const box = canvas.getBoundingClientRect();
            const span = Math.min(box.width, box.height);
            if (!span)
                return;
            canvas.setPointerCapture(e.pointerId);
            // Let the pointer take over at the displayed angle, even during a turn.
            if (yawOffset) {
                yaw = wrapAngle(yaw + yawOffset);
                yawOffset = 0;
                schedule();
            }
            // Pick exactly one gesture at pointer-down. A curved path, a corner
            // grab or a modifier released halfway through cannot change its meaning.
            const spin = e.shiftKey || settings.current.dragMode === 'spin';
            const rad = Math.PI / 180;
            drag = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                span,
                dial: spin
                    ? {
                        cx: box.left + box.width / 2,
                        cy: box.top + box.height / 2,
                        direction: Math.cos(yaw * rad) * Math.cos(tilt * rad) < 0 ? -1 : 1,
                        deadZone: Math.max(5, span * 0.055),
                    }
                    : undefined,
                startYaw: yaw,
                startTilt: tilt,
                moved: false,
            };
            updateInteraction();
        }
        function move(e) {
            if (!drag || drag.id !== e.pointerId)
                return;
            const dx = e.clientX - drag.x;
            const dy = e.clientY - drag.y;
            if (!drag.moved && Math.hypot(dx, dy) < 3)
                return;
            const dial = drag.dial;
            let delta = 0;
            if (dial) {
                const x = drag.x - dial.cx, y = drag.y - dial.cy;
                const nextX = e.clientX - dial.cx, nextY = e.clientY - dial.cy;
                drag.x = e.clientX;
                drag.y = e.clientY;
                // Radial movement has no angular component. Re-anchor when the
                // pointer crosses the hub, where the angle would jump by 180°.
                const cross = x * nextY - y * nextX;
                const dot = x * nextX + y * nextY;
                const inner = dial.deadZone ** 2;
                if (x * x + y * y < inner ||
                    nextX * nextX + nextY * nextY < inner ||
                    (dot < 0 && cross * cross < inner * (dx * dx + dy * dy)))
                    return;
                // Signed angular change stays continuous through the ±180° seam.
                delta = (dial.direction * Math.atan2(cross, dot) * 180) / Math.PI;
                if (Math.abs(delta) < 1e-6)
                    return;
            }
            drag.moved = true;
            preview ?? (preview = { yaw, tilt, rotation, time: performance.now() - 12 });
            if (dial) {
                rotation = wrapAngle(rotation + delta);
            }
            else {
                yaw = wrapAngle(drag.startYaw + (dx * 240) / drag.span);
                tilt = wrapAngle(drag.startTilt - (dy * 240) / drag.span);
            }
            schedule();
        }
        function endDrag(notify = true) {
            if (!drag)
                return;
            const { id, moved, dial } = drag;
            // Keep the grab point under the pointer until the dial is released.
            if (dial && moved && Math.abs(rotation) <= 3)
                rotation = 0;
            drag = undefined;
            if (canvas.hasPointerCapture(id))
                canvas.releasePointerCapture(id);
            updateInteraction();
            if (moved) {
                // Finish the short interpolation, then draw once at full quality.
                schedule();
                if (active && notify)
                    viewChange.current?.({ yaw, tilt, rotation });
            }
        }
        function blur() {
            endDrag();
        }
        function release(e) {
            if (drag?.id === e.pointerId)
                endDrag();
        }
        function sync(previous) {
            const s = settings.current;
            if (motion.matches || s.mode !== '3d')
                yawOffset = 0;
            if (!canDrag() ||
                previous.yaw !== s.yaw ||
                previous.tilt !== s.tilt ||
                previous.rotation !== s.rotation)
                endDrag(false);
            if (!canDrag())
                preview = undefined;
            if (!canDrag() || previous.yaw !== s.yaw)
                yaw = s.yaw;
            if (!canDrag() || previous.tilt !== s.tilt)
                tilt = s.tilt;
            if (previous.rotation !== s.rotation)
                rotation = s.rotation;
            updateInteraction();
            schedule();
        }
        function preferenceChanged() {
            sync(settings.current);
        }
        function visibilityChanged() {
            if (!visible || document.hidden)
                endDrag();
            else
                schedule();
        }
        const resize = new ResizeObserver(([entry]) => {
            const { width: w, height: h } = entry.contentRect;
            const ratio = Math.min(Math.max(2, window.devicePixelRatio || 1), 2.5, 2048 / Math.max(w, h));
            const shadowScale = clamp(Math.min(w, h) / 260, 2.8, 0.48);
            canvas.style.setProperty('--pin-unit', shadowScale + 'px');
            width = Math.round(w * ratio);
            height = Math.round(h * ratio);
            // The material sampling density only changes when the display size changes.
            const span = Math.max(width, height);
            requestedResolution = clamp(Math.ceil(Math.max(span * 1.45, Math.min(1024, span * 2)) / 128) * 128, 1536, 384);
            schedule();
        });
        const intersection = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !cache?.current && !image.src)
                image.src = logo;
            visibilityChanged();
        });
        image.crossOrigin = 'anonymous';
        image.decoding = 'async';
        image.onload = () => {
            loaded = true;
            schedule();
        };
        image.onerror = fail;
        host.style.removeProperty('--contact-w');
        canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
        setFailed(undefined);
        refresh.current = sync;
        resize.observe(host);
        intersection.observe(host);
        updateInteraction();
        motion.addEventListener('change', preferenceChanged);
        document.addEventListener('visibilitychange', visibilityChanged);
        canvas.addEventListener('pointerdown', start);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerup', release);
        canvas.addEventListener('pointercancel', release);
        canvas.addEventListener('lostpointercapture', release);
        window.addEventListener('blur', blur);
        return () => {
            active = false;
            endDrag();
            if (scheduled.delete(draw) && !scheduled.size) {
                cancelAnimationFrame(frameId);
                frameId = 0;
            }
            releaseWorker(id);
            releaseRenderer();
            releaseSurfaces(baked);
            resize.disconnect();
            intersection.disconnect();
            image.onload = image.onerror = null;
            refresh.current = () => { };
            motion.removeEventListener('change', preferenceChanged);
            document.removeEventListener('visibilitychange', visibilityChanged);
            canvas.removeEventListener('pointerdown', start);
            canvas.removeEventListener('pointermove', move);
            canvas.removeEventListener('pointerup', release);
            canvas.removeEventListener('pointercancel', release);
            canvas.removeEventListener('lostpointercapture', release);
            window.removeEventListener('blur', blur);
        };
    }, [logo, cache]);
    const fallback = failed === logo;
    return (_jsxs("span", { ref: wrapper, className: className, style: {
            display: 'inline-block',
            width: 280,
            maxWidth: '100%',
            position: 'relative',
            aspectRatio: options.mode === '3d' ? '4 / 5' : '1',
            verticalAlign: 'middle',
            ...style,
        }, children: [options.mode === '3d' && options.shadow && !fallback && (_jsx("span", { "aria-hidden": "true", style: {
                    position: 'absolute',
                    left: '50%',
                    top: 'var(--contact-y, 50%)',
                    width: 'var(--contact-w, 0%)',
                    height: '8%',
                    pointerEvents: 'none',
                    transform: 'translate(-50%,-36%)',
                    background: 'radial-gradient(ellipse at 50% 44%,rgba(38,28,18,.32),rgba(48,34,24,.12) 26%,transparent 67%),radial-gradient(ellipse at 55% 50%,rgba(64,44,26,.13),transparent 69%)',
                } })), _jsx("canvas", { ref: ref, role: alt ? 'img' : undefined, "aria-label": alt || undefined, "aria-hidden": !alt || fallback, style: {
                    display: fallback ? 'none' : 'block',
                    width: '100%',
                    height: '100%',
                    position: 'relative',
                    filter: options.shadow && options.mode === '2d'
                        ? 'drop-shadow(0 var(--pin-unit) var(--pin-unit) #2a1b1052) drop-shadow(1px calc(4 * var(--pin-unit)) calc(3 * var(--pin-unit)) #34210e30) drop-shadow(2px calc(9 * var(--pin-unit)) calc(9 * var(--pin-unit)) #22170723)'
                        : 'none',
                } }), fallback && (_jsx("img", { src: logo, alt: alt, style: { width: '100%', height: '100%', objectFit: 'contain' } }))] }));
});
