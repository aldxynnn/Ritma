import 'package:flutter/material.dart';

import 'ritma_brand.dart';

/// Illustrative photography, never represented as a particular tenant's room.
Future<void> showSpaceView(BuildContext context, {required bool studio}) {
  return showGeneralDialog<void>(
    context: context,
    transitionDuration: MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 500),
    pageBuilder: (_, _, _) => _SpaceView(studio: studio),
    transitionBuilder: (_, animation, _, child) {
      final curve = CurvedAnimation(
        parent: animation,
        curve: Curves.easeOutCubic,
      );
      return FadeTransition(
        opacity: curve,
        child: ScaleTransition(
          scale: Tween(begin: .86, end: 1.0).animate(curve),
          child: child,
        ),
      );
    },
  );
}

class _SpaceView extends StatefulWidget {
  const _SpaceView({required this.studio});
  final bool studio;
  @override
  State<_SpaceView> createState() => _SpaceViewState();
}

class _SpaceViewState extends State<_SpaceView> {
  bool closeUp = true;
  final controller = TransformationController();

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final studio = widget.studio;
    final photo = studio
        ? (closeUp ? ClubImages.reformer : ClubImages.studio)
        : (closeUp ? ClubImages.rack : ClubImages.gym);
    return Material(
      color: Colors.black,
      child: Stack(
        fit: StackFit.expand,
        children: [
          InteractiveViewer(
            transformationController: controller,
            maxScale: 4,
            child: AnimatedSwitcher(
              duration: MediaQuery.disableAnimationsOf(context)
                  ? Duration.zero
                  : const Duration(milliseconds: 520),
              layoutBuilder: (current, previous) => Stack(
                fit: StackFit.expand,
                children: [...previous, ?current],
              ),
              child: Image.asset(
                photo,
                key: ValueKey(photo),
                fit: BoxFit.cover,
                alignment: studio && closeUp
                    ? Alignment.center
                    : const Alignment(.48, 0),
              ),
            ),
          ),
          const IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.black87,
                    Colors.transparent,
                    Colors.transparent,
                    Colors.black87,
                  ],
                  stops: [0, .23, .66, 1],
                ),
              ),
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: Text(
                          'RITMA    /    SPACE PREVIEW',
                          style: TextStyle(
                            color: Colors.white,
                            letterSpacing: 1.5,
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      IconButton.filled(
                        tooltip: 'Close preview',
                        onPressed: () => Navigator.pop(context),
                        icon: const Icon(Icons.close),
                      ),
                    ],
                  ),
                  const Spacer(),
                  Text(
                    studio
                        ? (closeUp ? 'From the reformer' : 'Pilates studio')
                        : (closeUp ? 'At the rack' : 'Gym floor'),
                    style: Theme.of(context).textTheme.headlineSmall
                        ?.copyWith(color: Colors.white),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Illustrative view  ·  Pinch or scroll to zoom',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Colors.white),
                  ),
                  const SizedBox(height: 16),
                  Wrap(
                    alignment: WrapAlignment.center,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 8,
                    children: [
                      FilledButton.icon(
                        icon: const Icon(Icons.flip_camera_android_outlined),
                        onPressed: () {
                          controller.value = Matrix4.identity();
                          setState(() => closeUp = !closeUp);
                        },
                        label: Text(closeUp ? 'Room view' : 'Close view'),
                      ),
                      IconButton(
                        tooltip: 'Reset zoom',
                        onPressed: () => controller.value = Matrix4.identity(),
                        icon: const Icon(
                          Icons.center_focus_strong,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
