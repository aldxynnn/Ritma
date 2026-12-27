import 'package:flutter/material.dart';

class WalkView extends StatelessWidget {
  const WalkView({required this.progress, required this.fallback, super.key});
  final Animation<double> progress;
  final Widget fallback;

  @override
  Widget build(BuildContext context) => fallback;
}
