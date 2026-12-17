import cv2, numpy as np, sys
src, out = sys.argv[1], sys.argv[2]
im = cv2.imread(src)                      # BGR uint8
H, W = im.shape[:2]
f = im.astype(np.float32) / 255.0
bg = np.median(np.concatenate([im[:8].reshape(-1,3), im[:, :8].reshape(-1,3), im[:, -8:].reshape(-1,3)]), axis=0)

# 1) background: flood-fill from the border over near-background, low-saturation pixels
dist = np.abs(im.astype(np.int32) - bg.astype(np.int32)).sum(2)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
cand = ((dist < 26) & (hsv[..., 1] < 22)).astype(np.uint8)
# the soft ground shadow under the plinth also counts as background
low = slice(1400, None)
cand[low] |= ((hsv[low][..., 1] < 9) & (hsv[low][..., 2] > 180)).astype(np.uint8)
n, lab = cv2.connectedComponents(cand, connectivity=4)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bgmask = np.isin(lab, list(border)).astype(np.uint8)
bgmask = cv2.morphologyEx(bgmask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
alpha = 1.0 - bgmask.astype(np.float32)
alpha = cv2.GaussianBlur(cv2.erode(alpha, np.ones((2, 2), np.uint8)), (3, 3), 0)

# 2) masks
b, g, r = f[..., 0], f[..., 1], f[..., 2]
v = f.max(2)
sat = (v - f.min(2)) / (v + 1e-4)
stone = np.clip((r - b - 0.03) * 8, 0, 1) * np.clip((v - 0.45) * 4, 0, 1)
glass = np.clip((0.66 - v) * 5, 0, 1) * np.clip((0.42 - sat) * 6, 0, 1) * (1 - stone)
glass = cv2.GaussianBlur(glass, (3, 3), 0)

# window cells: lit / dim per apartment, aligned to storeys (~55 px) and bays (~26 px)
rng = np.random.default_rng(7)
cell = rng.random((H // 55 + 2, W // 26 + 2)).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W]
c = cell[(yy + 20) // 55, xx // 26]
level = np.where(c > 0.42, 0.55 + 0.45 * c, 0.12 + 0.2 * c)   # most homes lit at dusk
level[yy > 1290] = 0.95                                          # lobby fully lit
warm = np.stack([0.45, 0.72, 1.0], -1).astype(np.float32)        # BGR warm 2700K

# 3) dusk grade: cool ambient, warm uplight on stone, glowing interiors
dusk = f * np.array([0.6, 0.53, 0.5], np.float32)              # BGR multiply (blue hour)
dusk += f * stone[..., None] * np.array([0.05, 0.18, 0.28], np.float32)   # warm wash on stone
# vertical gradient: a little darker towards the top, like uplighting fading out
grad = np.clip(1.06 - (1 - yy / H) * 0.18, 0.86, 1.06)[..., None]
dusk *= grad
detail = np.clip(f.mean(2) * 1.6, 0.25, 1.0)[..., None]          # keep curtains/frames visible
interior = warm * level[..., None] * detail
dusk = dusk * (1 - glass[..., None] * 0.7) + interior * glass[..., None] * 0.95
dusk = np.clip(dusk, 0, 1)

rgba = np.dstack([dusk * 255, alpha * 255]).astype(np.uint8)
cv2.imwrite(out, rgba)
ys, xs = np.where(alpha > 0.5)
print('alpha bbox', xs.min(), xs.max(), ys.min(), ys.max(), 'glass%', round(float(glass.mean()) * 100, 1))
