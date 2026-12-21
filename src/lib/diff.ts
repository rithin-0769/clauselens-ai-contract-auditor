export interface DiffPart {
  type: "equal" | "del" | "add";
  text: string;
}

function tokenize(text: string): string[] {
  return text.match(/\S+\s*/g) ?? [];
}

function comparable(t: string): string {
  return t.trim().toLowerCase();
}

/** Word-level LCS diff: concatenating part.text reproduces clean spacing. */
export function computeWordDiff(original: string, revised: string): DiffPart[] {
  const a = tokenize(original);
  const b = tokenize(revised);

  if (a.length * b.length > 120000) {
    return [
      { type: "del", text: original },
      { type: "add", text: revised },
    ];
  }

  const n = a.length;
  const m = b.length;
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (comparable(a[i]) === comparable(b[j])) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const raw: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (comparable(a[i]) === comparable(b[j])) {
      raw.push({ type: "equal", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: "del", text: a[i] });
      i++;
    } else {
      raw.push({ type: "add", text: b[j] });
      j++;
    }
  }
  while (i < n) raw.push({ type: "del", text: a[i++] });
  while (j < m) raw.push({ type: "add", text: b[j++] });

  const merged: DiffPart[] = [];
  for (const part of raw) {
    const last = merged[merged.length - 1];
    if (last && last.type === part.type) {
      last.text += part.text;
    } else {
      merged.push({ ...part });
    }
  }
  return merged;
}
