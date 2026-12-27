import 'package:flutter/material.dart';

import '../theme/ritma_colors.dart';

abstract final class ClubImages {
  static const training = 'assets/images/training.jpg';
  static const gym = 'assets/images/gym.jpg';
  static const studio = 'assets/images/studio.jpg';
  static const rack = 'assets/images/rack.jpg';
  static const reformer = 'assets/images/reformer.jpg';
}

enum ClassArtwork {
  studio(ClubImages.studio),
  gym(ClubImages.gym),
  training(ClubImages.training);

  const ClassArtwork(this.photo);
  final String photo;

  static final _studio = RegExp('pilates|reformer', caseSensitive: false);
  static final _gym = RegExp(
    'barbell|strength|weightlifting|conditioning|hiit',
    caseSensitive: false,
  );

  static ClassArtwork forTitle(String title) {
    if (_studio.hasMatch(title)) return studio;
    if (_gym.hasMatch(title)) return gym;
    return training;
  }
}

class RitmaBrand extends StatelessWidget {
  const RitmaBrand({
    super.key,
    this.size = 26,
    this.onPhoto = false,
    this.markOnly = false,
  });
  final double size;
  final bool onPhoto, markOnly;

  @override
  Widget build(BuildContext context) {
    final dark = onPhoto || Theme.of(context).brightness == Brightness.dark;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Transform(
          transform: Matrix4.skewX(-.32),
          alignment: Alignment.center,
          child: Row(
            children: [
              for (final height in [.56, 1.0, .76])
                Container(
                  width: size * .24,
                  height: size * height,
                  margin: EdgeInsets.symmetric(horizontal: size * .055),
                  color: dark ? RitmaColors.electricLime : RitmaColors.graphite,
                ),
            ],
          ),
        ),
        if (!markOnly) SizedBox(width: size * .36),
        if (!markOnly)
          Text(
            'RITMA',
            textScaler: TextScaler.noScaling,
            style: TextStyle(
              fontFamily: 'Manrope',
              fontWeight: FontWeight.w800,
              fontSize: size,
              letterSpacing: -size * .04,
              height: 1,
              color: dark ? Colors.white : RitmaColors.graphite,
            ),
          ),
      ],
    );
  }
}

/// A single photographic surface for the pass, dashboard and workspace picker.
class ClubPanel extends StatelessWidget {
  const ClubPanel({
    super.key,
    required this.photo,
    required this.child,
    this.padding = 20,
    this.alignment = const Alignment(.42, -.32),
    this.shade = .42,
  });
  final String photo;
  final Widget child;
  final double padding;
  final Alignment alignment;
  final double shade;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        color: RitmaColors.obsidian,
        image: DecorationImage(
          image: AssetImage(photo),
          fit: BoxFit.cover,
          alignment: alignment,
        ),
      ),
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          gradient: LinearGradient(
            colors: [
              const Color(0xF5101211),
              Colors.black.withValues(alpha: shade),
            ],
          ),
        ),
        child: Padding(padding: EdgeInsets.all(padding), child: child),
      ),
    );
  }
}

class Reveal extends StatelessWidget {
  const Reveal({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) return child;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 550),
      curve: Curves.easeOutCubic,
      child: child,
      builder: (context, value, child) => Opacity(
        opacity: value,
        child: Transform.translate(
          offset: Offset(0, 24 * (1 - value)),
          child: child,
        ),
      ),
    );
  }
}
