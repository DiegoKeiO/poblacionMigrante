import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ApiError } from "@/api/client";
import { equipoApi } from "@/api/equipo.api";
import type { EnlaceGenerado } from "@/api/types";
import { Alert, Button, Field, Input, Modal } from "@/components/ui";

export function ModalInvitar({ abierto, onCerrar, onInvitado }: {
  abierto: boolean;
  onCerrar: () => void;
  onInvitado: (e: EnlaceGenerado) => void;
}) {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const invitar = useMutation({
    mutationFn: () => equipoApi.invitar(nombre.trim(), correo.trim()),
    onSuccess: (e) => {
      setNombre("");
      setCorreo("");
      onInvitado(e);
    },
  });

  const cerrar = () => {
    invitar.reset();
    onCerrar();
  };

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    invitar.mutate();
  }

  return (
    <Modal abierto={abierto} onCerrar={cerrar} titulo="Invitar a un trabajador(a)">
      <form onSubmit={onSubmit} className="mt-2 space-y-4">
        <p>Se creará una cuenta pendiente y obtendrá un enlace para que la persona defina su contraseña.</p>
        <Field label="Nombre completo" htmlFor="inv-nombre" requerido>
          <Input id="inv-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} minLength={3} maxLength={150} required autoFocus />
        </Field>
        <Field label="Correo institucional" htmlFor="inv-correo" requerido ayuda="Será su usuario para iniciar sesión.">
          <Input id="inv-correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
        </Field>
        {invitar.isError && (
          <Alert tono="error">{invitar.error instanceof ApiError ? invitar.error.message : "No se pudo crear la invitación."}</Alert>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variante="secundario" onClick={cerrar}>
            Cancelar
          </Button>
          <Button type="submit" cargando={invitar.isPending}>
            Generar invitación
          </Button>
        </div>
      </form>
    </Modal>
  );
}