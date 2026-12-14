import 'dart:async';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../config/app_config.dart';

enum _HealthStatus { idle, checking, ok, error }

/// Diálogo interactivo para configurar la URL base de conexión con el backend en caliente.
class ServerConfigDialog extends StatefulWidget {
  final AppConfig config;

  const ServerConfigDialog({super.key, required this.config});

  static Future<void> show(BuildContext context, AppConfig config) {
    return showDialog(
      context: context,
      builder: (ctx) => ServerConfigDialog(config: config),
    );
  }

  @override
  State<ServerConfigDialog> createState() => _ServerConfigDialogState();
}

class _ServerConfigDialogState extends State<ServerConfigDialog> {
  late final TextEditingController _controller;
  late bool _demoMode;
  _HealthStatus _healthStatus = _HealthStatus.idle;
  String? _healthDetail;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.config.baseUrl);
    _demoMode = widget.config.isDemoMode;
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _resetHealth() {
    if (_healthStatus != _HealthStatus.idle) {
      setState(() {
        _healthStatus = _HealthStatus.idle;
        _healthDetail = null;
      });
    }
  }

  String _buildHealthUrl(String rawBaseUrl) {
    var base = rawBaseUrl.trim();
    while (base.endsWith('/')) {
      base = base.substring(0, base.length - 1);
    }
    if (base.endsWith('/api/v1')) {
      base = base.substring(0, base.length - '/api/v1'.length);
    }
    return '$base/health';
  }

  Future<void> _checkHealth() async {
    final raw = _controller.text.trim();
    if (raw.isEmpty) return;

    final healthUrl = _buildHealthUrl(raw);
    final uri = Uri.tryParse(healthUrl);
    if (uri == null || !uri.hasScheme || !uri.hasAuthority) {
      setState(() {
        _healthStatus = _HealthStatus.error;
        _healthDetail = 'URL inválida';
      });
      return;
    }

    setState(() {
      _healthStatus = _HealthStatus.checking;
      _healthDetail = null;
    });

    try {
      final response = await http.get(uri).timeout(const Duration(seconds: 6));
      if (!mounted) return;

      if (response.statusCode >= 200 && response.statusCode < 300) {
        setState(() {
          _healthStatus = _HealthStatus.ok;
          _healthDetail = 'OK (${response.statusCode})';
        });
      } else {
        setState(() {
          _healthStatus = _HealthStatus.error;
          _healthDetail = 'HTTP ${response.statusCode}';
        });
      }
    } on TimeoutException {
      if (!mounted) return;
      setState(() {
        _healthStatus = _HealthStatus.error;
        _healthDetail = 'Sin respuesta (timeout)';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _healthStatus = _HealthStatus.error;
        _healthDetail = 'Sin conexión';
      });
    }
  }

  void _save() {
    final text = _controller.text.trim();
    if (text.isNotEmpty) {
      widget.config.setBaseUrl(text);
    }
    widget.config.setDemoMode(_demoMode);
    Navigator.of(context).pop();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(_demoMode
            ? 'Modo Demostración activado (Datos simulados)'
            : 'URL del servidor actualizada: $text'),
        backgroundColor: _demoMode ? Colors.orange.shade800 : Colors.teal,
      ),
    );
  }

  Widget _buildHealthButton() {
    Color bgColor;
    Color fgColor;
    Widget iconWidget;
    String label;

    switch (_healthStatus) {
      case _HealthStatus.checking:
        bgColor = Colors.blueGrey.shade50;
        fgColor = Colors.blueGrey.shade700;
        iconWidget = const SizedBox(
          width: 14,
          height: 14,
          child: CircularProgressIndicator(strokeWidth: 2),
        );
        label = 'Verificando /health...';
        break;
      case _HealthStatus.ok:
        bgColor = Colors.green.shade700;
        fgColor = Colors.white;
        iconWidget = const Icon(Icons.check_circle, size: 18, color: Colors.white);
        label = 'Health OK — Servidor activo';
        break;
      case _HealthStatus.error:
        bgColor = Colors.red.shade700;
        fgColor = Colors.white;
        iconWidget = const Icon(Icons.error_outline, size: 18, color: Colors.white);
        label = 'Health: ${_healthDetail ?? 'Sin respuesta'}';
        break;
      case _HealthStatus.idle:
        bgColor = Colors.teal.shade50;
        fgColor = Colors.teal.shade800;
        iconWidget = Icon(Icons.monitor_heart_outlined, size: 18, color: Colors.teal.shade800);
        label = 'Probar servidor (/health)';
        break;
    }

    return SizedBox(
      width: double.infinity,
      child: ElevatedButton.icon(
        key: const Key('healthCheckButton'),
        onPressed: _healthStatus == _HealthStatus.checking ? null : _checkHealth,
        icon: iconWidget,
        label: Text(label, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
        style: ElevatedButton.styleFrom(
          backgroundColor: bgColor,
          foregroundColor: fgColor,
          disabledBackgroundColor: bgColor,
          disabledForegroundColor: fgColor,
          elevation: 0,
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Row(
        children: [
          Icon(Icons.settings_ethernet, color: Color(0xFF1565C0)),
          SizedBox(width: 8),
          Text('Ajustes de Conexión', style: TextStyle(fontSize: 18)),
        ],
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Configura la dirección IP o URL base del servicio backend externo:',
              style: TextStyle(fontSize: 13, color: Colors.black87),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _controller,
              onChanged: (_) => _resetHealth(),
              decoration: const InputDecoration(
                labelText: 'URL Base de la API',
                hintText: 'https://educca.cocorium.online/api/v1',
                prefixIcon: Icon(Icons.link),
              ),
              keyboardType: TextInputType.url,
            ),
            const SizedBox(height: 10),
            _buildHealthButton(),
            const SizedBox(height: 14),
            Container(
              decoration: BoxDecoration(
                color: _demoMode ? Colors.orange.shade50 : Colors.grey.shade50,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: _demoMode ? Colors.orange.shade300 : Colors.grey.shade300,
                ),
              ),
              child: SwitchListTile(
                value: _demoMode,
                activeColor: Colors.orange.shade800,
                title: const Text(
                  'Modo Demostración (Simulado)',
                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold),
                ),
                subtitle: const Text(
                  'Permite probar flujos completos de registro, login y escaneo sin necesidad del backend Go en ejecución.',
                  style: TextStyle(fontSize: 11),
                ),
                onChanged: (val) {
                  setState(() {
                    _demoMode = val;
                  });
                },
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'Accesos rápidos para pruebas:',
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: [
                ActionChip(
                  label: const Text('Cloud (educca.cocorium.online)', style: TextStyle(fontSize: 11)),
                  onPressed: () {
                    _controller.text = 'https://educca.cocorium.online/api/v1';
                    _resetHealth();
                  },
                ),
                ActionChip(
                  label: const Text('Emulador (10.0.2.2:8080)', style: TextStyle(fontSize: 11)),
                  onPressed: () {
                    _controller.text = 'http://10.0.2.2:8080/api/v1';
                    _resetHealth();
                  },
                ),
                ActionChip(
                  label: const Text('Restablecer', style: TextStyle(fontSize: 11)),
                  onPressed: () {
                    _controller.text = AppConfig.defaultBaseUrl;
                    _resetHealth();
                  },
                ),
              ],
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancelar'),
        ),
        ElevatedButton(
          onPressed: _save,
          child: const Text('Guardar'),
        ),
      ],
    );
  }
}
