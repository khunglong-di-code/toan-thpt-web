"use client";

import { useState } from "react";
import { stripNonAscii } from "@/lib/validate";

// Ô mật khẩu chặn chữ có dấu: bộ gõ tiếng Việt (Telex/VNI) sẽ không chèn được dấu
export default function PasswordInput(props: { id: string; name: string; autoComplete: string; placeholder?: string }) {
  const [value, setValue] = useState("");
  const [warned, setWarned] = useState(false);

  const update = (raw: string) => {
    const clean = stripNonAscii(raw);
    setWarned(clean !== raw);
    setValue(clean);
  };

  return (
    <>
      <input
        {...props}
        type="password"
        lang="en"
        inputMode="text"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={(e) => update(e.target.value)}
        onCompositionEnd={(e) => update((e.target as HTMLInputElement).value)}
      />
      {warned && <div className="hint">Mật khẩu không dùng dấu tiếng Việt, ký tự có dấu đã được bỏ.</div>}
    </>
  );
}
