"""
Serializers — App Avisos.
Validación de reglas de negocio RN-02 y RN-03, y serialización para la API REST.
"""

from django.utils import timezone
from rest_framework import serializers

from apps.usuarios.serializers import UsuarioLiteSerializer

from .models import Aviso


class AvisoSerializer(serializers.ModelSerializer):
    """
    Serializer de Avisos Institucionales:
    - Transforma las instancias del modelo Aviso a JSON y viceversa.
    - Valida de forma estricta las reglas de negocio RN-02 y RN-03 en el método `validate()`.
    - Valida la coherencia de la ventana de vigencia (`fecha_inicio` y `fecha_fin`).
    - Protege campos inmutables como `id_aviso`, `fecha_publicacion` y `id_autor`.
    """

    # Representación anidada del autor para mostrar nombre completo y rol sin exponer credenciales
    autor = UsuarioLiteSerializer(source="id_autor", read_only=True)
    
    # Campo computado que devuelve el grado, sección y turno como texto amigable
    curso_nombre = serializers.SerializerMethodField()

    # Campos computados según el reloj del servidor para evitar desfases con el cliente
    esta_expirado = serializers.SerializerMethodField()
    esta_programado = serializers.SerializerMethodField()

    class Meta:
        model = Aviso
        fields = [
            "id_aviso",
            "titulo",
            "contenido",
            "fecha_publicacion",
            "fecha_inicio",
            "fecha_fin",
            "esta_expirado",
            "esta_programado",
            "tipo_aviso",
            "estado_activo",
            "id_autor",
            "id_curso",
            "autor",
            "curso_nombre",
        ]
        # Campos de solo lectura para evitar que el cliente manipule el autor o la fecha de registro
        read_only_fields = ["id_aviso", "fecha_publicacion", "id_autor", "esta_expirado", "esta_programado"]

    def get_curso_nombre(self, obj):
        """Devuelve la representación textual del curso si está asignado."""
        if obj.id_curso:
            return str(obj.id_curso)
        return None

    def get_esta_expirado(self, obj):
        """Indica si la fecha y hora de fin ya venció respecto a la hora actual."""
        if obj.fecha_fin is None:
            return False
        return obj.fecha_fin < timezone.now()

    def get_esta_programado(self, obj):
        """Indica si el aviso aún no alcanzó su fecha y hora de inicio."""
        if obj.fecha_inicio is None:
            return False
        return obj.fecha_inicio > timezone.now()

    def validate(self, attrs):
        """
        Validaciones de Dominio y Reglas de Negocio Institucionales:
        - RN-02: Aviso 'General' → Exclusivo de Administradores, id_curso debe ser NULL.
        - RN-03: Aviso 'Especifico' → Requiere obligatoriamente un curso válido.
        - RBAC: Los tutores (Padre) no pueden emitir ningún comunicado.
        - Vigencia: fecha_fin no puede ser menor a fecha_inicio.
        """
        request = self.context.get("request")
        tipo = attrs.get("tipo_aviso", getattr(self.instance, "tipo_aviso", None))
        id_curso = attrs.get("id_curso", getattr(self.instance, "id_curso", None))
        fecha_inicio = attrs.get("fecha_inicio", getattr(self.instance, "fecha_inicio", timezone.now()))
        fecha_fin = attrs.get("fecha_fin", getattr(self.instance, "fecha_fin", None))

        # Defensa en profundidad: Bloquear cualquier intento de publicación si el rol es Padre
        if request and request.user.rol == "Padre":
            raise serializers.ValidationError(
                {"detail": "Los tutores no tienen permisos para publicar comunicados."}
            )

        # Validar coherencia de fechas de vigencia
        if fecha_inicio and fecha_fin and fecha_fin < fecha_inicio:
            raise serializers.ValidationError(
                {"fecha_fin": "La fecha y hora de fin no puede ser anterior a la fecha de inicio."}
            )

        # Regla RN-02: General exclusivo para Administradores
        if tipo == "General":
            if request and request.user.rol != "Administrador":
                raise serializers.ValidationError(
                    {"tipo_aviso": "Solo los administradores pueden publicar avisos generales."}
                )
            # Garantiza que en la base de datos id_curso sea NULL para avisos generales
            attrs["id_curso"] = None

        # Regla RN-03: Específico requiere forzosamente un curso asignado
        elif tipo == "Especifico":
            if not id_curso:
                raise serializers.ValidationError(
                    {"id_curso": "Los avisos específicos requieren asignar un curso/sección válido."}
                )

        return attrs
