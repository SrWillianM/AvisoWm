# Generated manually for SCAU — ventana de vigencia (fecha_inicio, fecha_fin)

import django.utils.timezone
from django.db import migrations, models
from django.db.models import F


def copiar_fecha_publicacion(apps, schema_editor):
    """Inicializa fecha_inicio con fecha_publicacion en avisos ya existentes."""
    Aviso = apps.get_model("avisos", "Aviso")
    Aviso.objects.all().update(fecha_inicio=F("fecha_publicacion"))


class Migration(migrations.Migration):

    dependencies = [
        ("avisos", "0002_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="aviso",
            name="fecha_inicio",
            field=models.DateTimeField(default=django.utils.timezone.now),
        ),
        migrations.AddField(
            model_name="aviso",
            name="fecha_fin",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.RunPython(copiar_fecha_publicacion, migrations.RunPython.noop),
    ]
