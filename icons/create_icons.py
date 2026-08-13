import struct, zlib, os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def make_png(size):
    BG     = (19,  19,  31)   # #13131f
    SHIELD = (99, 102, 241)   # #6366f1 indigo
    WHITE  = (255, 255, 255)

    cx = size / 2.0
    # Shield bounding box (relative to size)
    pad   = size * 0.10
    left  = pad
    right = size - pad
    top   = pad
    bot   = size - pad * 0.4

    def in_shield(x, y):
        # Normalise x to -1..1 within the shield width
        w = (right - left) / 2.0
        nx = (x - cx) / w             # -1 … 1
        # Normalise y to 0..1 within the shield height
        ny = (y - top) / (bot - top)  # 0 … 1

        if ny < 0 or ny > 1:
            return False
        # Upper portion: full width
        if ny < 0.55:
            return abs(nx) < 1.0
        # Lower portion: tapers to a point
        taper = 1.0 - (ny - 0.55) / 0.45
        return abs(nx) < taper

    def in_check(x, y):
        # Simple checkmark for sizes >= 32
        if size < 32:
            return False
        s = size
        # Three control segments of the tick
        # left foot: from (0.25, 0.58) to (0.42, 0.72)
        # right arm: from (0.42, 0.72) to (0.72, 0.38)
        lw = max(1, s * 0.07)  # line half-width
        def seg_dist(px, py, x1, y1, x2, y2):
            dx, dy = x2 - x1, y2 - y1
            t = max(0, min(1, ((px-x1)*dx + (py-y1)*dy) / (dx*dx+dy*dy)))
            return ((px-(x1+t*dx))**2 + (py-(y1+t*dy))**2) ** 0.5
        ax, ay = s*0.27, s*0.57
        bx, by = s*0.43, s*0.72
        cx2, cy2 = s*0.73, s*0.36
        return seg_dist(x, y, ax, ay, bx, by) < lw or seg_dist(x, y, bx, by, cx2, cy2) < lw

    pixels = []
    for y in range(size):
        for x in range(size):
            if in_shield(x + 0.5, y + 0.5):
                if in_check(x + 0.5, y + 0.5):
                    pixels.extend(WHITE)
                else:
                    pixels.extend(SHIELD)
            else:
                pixels.extend(BG)

    def chunk(tag, data):
        c = tag + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xFFFFFFFF)

    ihdr = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    rows = b''.join(b'\x00' + bytes(pixels[y*size*3:(y+1)*size*3]) for y in range(size))

    return (b'\x89PNG\r\n\x1a\n'
            + chunk(b'IHDR', ihdr)
            + chunk(b'IDAT', zlib.compress(rows, 9))
            + chunk(b'IEND', b''))

for size in [16, 48, 128]:
    path = os.path.join(BASE_DIR, f'icon{size}.png')
    with open(path, 'wb') as f:
        f.write(make_png(size))
    print(f'OK  icon{size}.png  ({os.path.getsize(path)} bytes)')
