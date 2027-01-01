const check = document.querySelector("#proof");
const submitProof = check.querySelector("button");
submitProof.onclick = async () => {
  submitProof.disabled = true;
  submitProof.textContent = "Checking…";
  const prefix = check.elements.proof.value;
  const encoder = new TextEncoder();
  try {
    for (let n = 0; n < 1_000_000; n += 128) {
      const batch = Array.from({ length: 128 }, (_, i) => `${prefix}:${n + i}`);
      const hashes = await Promise.all(
        batch.map((value) =>
          crypto.subtle.digest("SHA-256", encoder.encode(value)),
        ),
      );
      const match = hashes.findIndex(
        (hash) => new DataView(hash).getUint16(0) === 0,
      );
      if (match >= 0) {
        check.elements.proof.value = batch[match];
        check.submit();
        return;
      }
    }
  } catch {
    submitProof.textContent = "Check failed. Remove the link and try again.";
    return;
  }
  submitProof.textContent = "Reload the page to try again.";
};
