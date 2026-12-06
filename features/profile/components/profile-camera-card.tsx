"use client";

import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCamera } from "@/features/member/hooks/use-camera";

export function ProfileCameraCard() {
  const camera = useCamera();
  const busy = camera.status === "scanning";
  async function scan() { await camera.scan(); camera.stop(); }
  async function select(id: string) { await camera.select(id); camera.stop(); }
  return <Card><CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Camera className="size-4" aria-hidden />Kamera Latihan</CardTitle></CardHeader>
    <CardContent className="space-y-3">
      <p className="text-xs text-muted-foreground">Pindai kamera perangkat ini. Izin kamera hanya diminta saat tombol ditekan; kamera ditutup setelah pemeriksaan.</p>
      <Button type="button" variant="outline" disabled={busy} onClick={() => void scan()}>{busy ? "Memindai…" : "Pindai kamera perangkat"}</Button>
      {camera.cameras.length > 0 ? <div className="space-y-1.5"><label htmlFor="profil-camera" className="block text-xs font-medium">Kamera pilihan</label><select id="profil-camera" value={camera.selectedId} disabled={busy} onChange={event => void select(event.target.value)} className="h-11 w-full min-w-0 rounded-xl border bg-background px-3 text-sm">
        {camera.cameras.map(device => <option key={device.id} value={device.id}>{device.label}</option>)}
      </select></div> : <p className="text-xs text-muted-foreground">Belum ada kamera yang dipindai.</p>}
      {camera.error && <p role="alert" className="text-xs text-destructive">{camera.error}</p>}
      <p className="text-xs text-muted-foreground">Pilihan disimpan pada browser ini dan digunakan pada halaman latihan.</p>
    </CardContent>
  </Card>;
}
