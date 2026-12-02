import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Mail, MessageCircle } from "lucide-react";
import type { EnlaceGenerado } from "@/api/types";
import { Alert, Button, Modal } from "@/components/ui";
import { fechaHora, primerNombre } from "@/lib/formato";

export function ModalEnlace({ enlace, institucion, onCerrar }: {
  enlace: EnlaceGenerado | null;
  institucion?: string;
  onCerrar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  if (!enlace) return null;

  const esInvitacion = enlace.tipo === "invitacion";
  const nombre = primerNombre(enlace.miembro.nombre_completo);
  const mensaje = esInvitacion
    ? `Hola ${nombre}, te invito a EmpleoIA Migrante${institucion ? ` (${institucion})` : ""}. Activa tu cuenta con este enlace (vence el ${fechaHora(enlace.expira)}): ${enlace.url}`
    : `Hola ${nombre}, este es tu enlace para restablecer tu contraseña de EmpleoIA Migrante (vence el ${fechaHora(enlace.expira)}): ${enlace.url}`;
  const asunto = esInvitacion ? "Invitación a EmpleoIA Migrante" : "Restablecer contraseña de EmpleoIA Migrante";

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace!.url);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch {
    }
  }

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={esInvitacion ? `Invitación para ${enlace.miembro.nombre_completo}` : `Restablecer contraseña de ${enlace.miembro.nombre_completo}`}
      acciones={<Button onClick={onCerrar}>Listo</Button>}
    >
      <div className="space-y-4">
        <p>
          Comparta este enlace con <strong>{enlace.miembro.correo}</strong>. Sirve una sola vez y vence el{" "}
          <strong>{fechaHora(enlace.expira)}</strong>
        </p>

        <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4">
          <QRCodeSVG value={enlace.url} size={168} marginSize={1} />
          <p className="text-xs text-slate-500">Puede escanearlo con la cámara del celular.</p>
        </div>

        <div className="flex gap-2">
          <input readOnly value={enlace.url} onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 font-mono text-xs text-slate-700" />
          <Button variante="secundario" onClick={copiar}>
            {copiado ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
            {copiado ? "Copiado" : "Copiar"}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer">
            <Button variante="secundario" bloque>
              <MessageCircle className="size-4 text-emerald-600" /> WhatsApp
            </Button>
          </a>
          <a href={`mailto:${enlace.miembro.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(mensaje)}`}>
            <Button variante="secundario" bloque>
              <Mail className="size-4 text-brand-700" /> Correo
            </Button>
          </a>
        </div>

        <Alert tono="aviso">
          Por seguridad, el sistema no guarda el enlace: <strong>después de cerrar esta ventana no podrá volver a verlo</strong>.
          Si se pierde, genere uno nuevo (el anterior deja de funcionar).
        </Alert>
      </div>
    </Modal>
  );
}