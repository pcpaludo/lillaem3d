// Lê o XML de um objeto 3MF e grava vértices (float32 x3) e triângulos (int32 x3) em binário.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); if (!f) { perror("abrir"); return 1; }
  fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
  char *s = malloc(n + 1); fread(s, 1, n, f); s[n] = 0; fclose(f);
  FILE *fv = fopen(argv[2], "wb"), *ft = fopen(argv[3], "wb");
  long nv = 0, nt = 0; char *p = s;
  while ((p = strchr(p, '<'))) {
    if (!strncmp(p, "<vertex ", 8)) {
      float v[3]; char *q = p;
      for (int k = 0; k < 3; k++) { q = strchr(q, '"'); v[k] = strtof(q + 1, &q); q++; }
      fwrite(v, 4, 3, fv); nv++; p = q;
    } else if (!strncmp(p, "<triangle ", 10)) {
      int t[3]; char *q = p;
      for (int k = 0; k < 3; k++) { q = strchr(q, '"'); t[k] = (int)strtol(q + 1, &q, 10); q++; }
      fwrite(t, 4, 3, ft); nt++; p = q;
    } else p++;
  }
  fclose(fv); fclose(ft); printf("vertices %ld triangulos %ld\n", nv, nt); return 0;
}
