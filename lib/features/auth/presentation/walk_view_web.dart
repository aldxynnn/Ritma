import 'dart:js_interop';

import 'package:flutter/material.dart';
import 'package:web/web.dart' as web;

@JS('ritmaWalk')
external _Renderer? _create(web.HTMLCanvasElement canvas);

extension type _Renderer(JSObject _) implements JSObject {
  external void draw(double position);
  external void dispose();
}

class WalkView extends StatefulWidget {
  const WalkView({required this.progress, required this.fallback, super.key});
  final Animation<double> progress;
  final Widget fallback;

  @override
  State<WalkView> createState() => _WalkViewState();
}

class _WalkViewState extends State<WalkView> {
  _Renderer? _renderer;
  bool _failed = false;
  web.HTMLCanvasElement? _canvas;
  late final JSFunction _lost = ((web.Event _) => _fail()).toJS;

  void _fail() {
    if (mounted) setState(() => _failed = true);
  }

  void _draw() => _renderer?.draw(widget.progress.value);

  void _mount(Object element) {
    if (!mounted) return;
    final canvas = element as web.HTMLCanvasElement;
    _canvas = canvas;
    canvas.style
      ..width = '100%'
      ..height = '100%'
      ..pointerEvents = 'none'
      ..display = 'block';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('webglcontextlost', _lost);
    try {
      _renderer = _create(canvas);
    } catch (_) {
      // An older cached bootstrap or a blocked WebGL context can omit the renderer.
    }
    if (_renderer == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _fail());
      return;
    }
    widget.progress.addListener(_draw);
    _draw();
  }

  @override
  void dispose() {
    widget.progress.removeListener(_draw);
    _canvas?.removeEventListener('webglcontextlost', _lost);
    _renderer?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => _failed
      ? widget.fallback
      : IgnorePointer(
          child: HtmlElementView.fromTagName(
            tagName: 'canvas',
            onElementCreated: _mount,
          ),
        );
}
