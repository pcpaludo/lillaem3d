// Rasterizador simples com z-buffer para a prévia 3D (usado via ctypes).
#include <math.h>
#include <stdlib.h>
#include <string.h>

void normais(const float *V, int nv, const int *T, int nt, float *N) {
  memset(N, 0, sizeof(float) * 3 * nv);
  for (int i = 0; i < nt; i++) {
    const int a = T[3*i], b = T[3*i+1], c = T[3*i+2];
    float ux = V[3*b]-V[3*a], uy = V[3*b+1]-V[3*a+1], uz = V[3*b+2]-V[3*a+2];
    float vx = V[3*c]-V[3*a], vy = V[3*c+1]-V[3*a+1], vz = V[3*c+2]-V[3*a+2];
    float nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx;  // peso pela área
    N[3*a]+=nx; N[3*a+1]+=ny; N[3*a+2]+=nz;
    N[3*b]+=nx; N[3*b+1]+=ny; N[3*b+2]+=nz;
    N[3*c]+=nx; N[3*c+1]+=ny; N[3*c+2]+=nz;
  }
  for (int i = 0; i < nv; i++) {
    float l = sqrtf(N[3*i]*N[3*i]+N[3*i+1]*N[3*i+1]+N[3*i+2]*N[3*i+2]);
    if (l > 0) { N[3*i]/=l; N[3*i+1]/=l; N[3*i+2]/=l; }
  }
}

// cam: C[3], r[3], u[3], f[3], F, cx, cy  (pixel = cx + F*x/z, cy - F*y/z)
// saida: zbuf (W*H, +inf onde vazio) e, se nbuf != NULL, normal interpolada (W*H*3)
void render(const float *V, int nv, const int *T, int nt, const float *N, const double *cam,
            int W, int H, float *zbuf, float *nbuf) {
  float *P = malloc(sizeof(float) * 3 * nv);
  const double *C = cam, *r = cam+3, *u = cam+6, *f = cam+9; double F = cam[12], cx = cam[13], cy = cam[14];
  for (int i = 0; i < nv; i++) {
    double dx = V[3*i]-C[0], dy = V[3*i+1]-C[1], dz = V[3*i+2]-C[2];
    double x = dx*r[0]+dy*r[1]+dz*r[2], y = dx*u[0]+dy*u[1]+dz*u[2], z = dx*f[0]+dy*f[1]+dz*f[2];
    P[3*i] = (float)(cx + F*x/z); P[3*i+1] = (float)(cy - F*y/z); P[3*i+2] = (float)z;
  }
  for (int i = 0; i < W*H; i++) zbuf[i] = INFINITY;
  for (int t = 0; t < nt; t++) {
    const int ia = T[3*t], ib = T[3*t+1], ic = T[3*t+2];
    float ax = P[3*ia], ay = P[3*ia+1], az = P[3*ia+2];
    float bx = P[3*ib], by = P[3*ib+1], bz = P[3*ib+2];
    float qx = P[3*ic], qy = P[3*ic+1], qz = P[3*ic+2];
    float area = (bx-ax)*(qy-ay) - (by-ay)*(qx-ax);
    if (fabsf(area) < 1e-12f) continue;
    int x0 = (int)floorf(fminf(ax, fminf(bx, qx))), x1 = (int)ceilf(fmaxf(ax, fmaxf(bx, qx)));
    int y0 = (int)floorf(fminf(ay, fminf(by, qy))), y1 = (int)ceilf(fmaxf(ay, fmaxf(by, qy)));
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > W-1) x1 = W-1; if (y1 > H-1) y1 = H-1;
    float inv = 1.0f / area;
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
      float px = x + 0.5f, py = y + 0.5f;
      float w0 = ((bx-px)*(qy-py) - (by-py)*(qx-px)) * inv;
      float w1 = ((qx-px)*(ay-py) - (qy-py)*(ax-px)) * inv;
      float w2 = 1.0f - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      float z = w0*az + w1*bz + w2*qz;
      int k = y*W + x;
      if (z < zbuf[k]) {
        zbuf[k] = z;
        if (nbuf) for (int c = 0; c < 3; c++) nbuf[3*k+c] = w0*N[3*ia+c] + w1*N[3*ib+c] + w2*N[3*ic+c];
      }
    }
  }
  free(P);
}
