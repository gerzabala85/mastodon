# frozen_string_literal: true

# Valores por defecto de Barrani Social: reglas del servidor. Solo se cargan si el servidor todavía
# no tiene ninguna regla, así no pisan las que ya haya definido la moderación.
# Se pueden editar o borrar desde Administración → Reglas del servidor.
if !Rails.env.test? && Rule.kept.none?
  [
    ['Tratá a los demás con respeto', 'Nada de insultos, acoso, discriminación ni discursos de odio por origen, género, orientación, religión, discapacidad o lo que sea.'],
    ['Nada de contenido ilegal', 'Respetá las leyes argentinas. No se permite contenido que explote a menores, ni la difusión de material íntimo sin consentimiento.'],
    ['Marcá el contenido sensible', 'Usá la advertencia de contenido para spoilers, violencia, temas delicados o contenido para adultos, y marcá las imágenes como sensibles cuando corresponda.'],
    ['No hagas spam', 'Nada de publicidad masiva, cadenas, publicaciones automatizadas sin avisar ni cuentas creadas para inflar números.'],
    ['No difundas desinformación a sabiendas', 'Chequeá antes de compartir, sobre todo en temas de salud y elecciones.'],
    ['Cuidá la privacidad ajena', 'No publiques datos personales de otras personas (dirección, teléfono, documentos) sin su permiso.'],
    ['Los bots tienen que identificarse', 'Las cuentas automatizadas deben marcarse como bot en su perfil.'],
  ].each_with_index do |(text, hint), priority|
    Rule.create!(text: text, hint: hint, priority: priority)
  end
end

# Texto de la página "Acerca de". Solo se carga si todavía está vacío; se edita
# desde Administración → Configuración del servidor → Acerca de.
if !Rails.env.test? && Setting.find_by(var: 'site_extended_description')&.value.blank?
  Setting.site_extended_description = <<~MARKDOWN
    **Barrani Social** es una red social libre, sin publicidad y sin algoritmos que decidan qué ves: tu línea de tiempo es cronológica y la armás vos.

    Somos parte del _fediverso_: desde acá podés seguir y charlar con gente de miles de servidores de Mastodon y otras redes compatibles, y ellos con vos.

    La moderación la hace un equipo humano y local. Si ves algo que rompe las reglas, denuncialo y lo revisamos.
  MARKDOWN
end
