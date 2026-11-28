"use client";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { forwardRef, useState } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { T } from "./textos";

type Props = Omit<React.ComponentProps<"input">, "type"> & { onMayus?: (activo: boolean) => void };

/** Contraseña con botón de mostrar/ocultar y detección de Bloq Mayús. */
export const CampoContrasena = forwardRef<HTMLInputElement, Props>(function CampoContrasena({ onMayus, disabled, ...props }, ref) {
  const [visible, setVisible] = useState(false);
  const revisar = (e: React.KeyboardEvent<HTMLInputElement>) => onMayus?.(e.getModifierState?.("CapsLock") ?? false);
  return (
    <InputGroup className="h-11 rounded-lg bg-background">
      <InputGroupInput
        ref={ref}
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        className="h-11 px-3 text-base"
        onKeyDown={revisar}
        onKeyUp={revisar}
        onBlur={() => onMayus?.(false)}
        disabled={disabled}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          className="size-9"
          aria-pressed={visible}
          aria-label={visible ? T.ocultar : T.mostrar}
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
});
