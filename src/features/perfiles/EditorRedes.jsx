import Input from '@/components/ui/Input.jsx'
import Card from '@/components/ui/Card.jsx'
import { PLATAFORMAS } from '@/lib/redes.js'

export default function EditorRedes({ value = {}, onChange, errores = {} }) {
  function cambiar(plataforma, texto) {
    onChange({ ...value, [plataforma]: texto })
  }

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-bold">Redes sociales</h2>
        <p className="mt-1 text-sm text-muted">
          Sumá tus enlaces para que te encuentren fuera de ChangAr. Son opcionales y se
          muestran en tu perfil público.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {PLATAFORMAS.map((plataforma) => (
          <Input
            key={plataforma.id}
            label={plataforma.nombre}
            name={`red-${plataforma.id}`}
            value={value[plataforma.id] ?? ''}
            onChange={(evento) => cambiar(plataforma.id, evento.target.value)}
            placeholder={plataforma.placeholder}
            ayuda={plataforma.ayuda}
            error={errores[plataforma.id]}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="url"
          />
        ))}
      </div>
    </Card>
  )
}
