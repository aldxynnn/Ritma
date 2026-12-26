import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/router/app_routes.dart';
import '../../../core/theme/ritma_colors.dart';
import '../../../core/widgets/ritma_brand.dart';
import '../../../core/widgets/space_view.dart';
import '../application/auth_providers.dart';

const _lime = RitmaColors.electricLime;
const _small = TextStyle(
  fontFamily: 'Manrope',
  fontSize: 11,
  fontWeight: FontWeight.w800,
  letterSpacing: 1.8,
  color: Colors.white,
);
const _scenes = [
  (
    name: 'Overview',
    photo: ClubImages.training,
    category: 'FITNESS MANAGEMENT',
    title: 'FIND YOUR',
    accent: 'RHYTHM.',
    description: 'One platform for gym access, class bookings and the people who run your club.',
    action: 'Explore spaces',
  ),
  (
    name: 'Gym floor',
    photo: ClubImages.gym,
    category: 'MEMBERSHIP & ACCESS',
    title: 'OWN THE',
    accent: 'FLOOR.',
    description: 'Check in with a rotating QR pass. Track visits, personal training credits and memberships across branches.',
    action: 'View equipment',
  ),
  (
    name: 'Studio',
    photo: ClubImages.studio,
    category: 'CLASSES & BOOKINGS',
    title: 'MOVE AS',
    accent: 'ONE.',
    description: 'See available spots, book a class with credits or join the waitlist when the studio fills up.',
    action: 'View from reformer',
  ),
];

class ClubTour extends ConsumerStatefulWidget {
  const ClubTour({super.key});
  @override
  ConsumerState<ClubTour> createState() => _ClubTourState();
}

class _ClubTourState extends ConsumerState<ClubTour> {
  int _index = 0;
  Duration? _lastWheel;
  double _distance = 0;

  void _go(int target) {
    if (target != _index) setState(() => _index = target % _scenes.length);
  }

  void _wheel(PointerSignalEvent event) {
    if (event is! PointerScrollEvent || event.scrollDelta.dy == 0) return;
    final previous = _lastWheel;
    if (previous != null &&
        event.timeStamp - previous < const Duration(milliseconds: 700)) {
      return;
    }
    _lastWheel = event.timeStamp;
    _go(_index + event.scrollDelta.dy.sign.toInt());
  }

  void _endDrag(DragEndDetails details) {
    final speed = details.primaryVelocity ?? 0;
    final motion = speed.abs() > 320 ? speed : _distance;
    if (motion.abs() > 32) _go(_index - motion.sign.toInt());
  }

  Future<void> _tryDemo() async {
    final account = await showDialog<String>(
      context: context,
      builder: (_) => const _DemoChooser(),
    );
    if (!mounted ||
        account == null ||
        ref.read(appModeProvider) != AppMode.demoSandbox) {
      return;
    }
    final result = await ref
        .read(authControllerProvider.notifier)
        .signInWithEmail(email: account, password: 'RitmaDemo1!');
    if (!mounted) return;
    result.when(
      success: (_) {},
      failure: (failure) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(failure.message)));
      },
    );
  }

  void _action() {
    if (_index == 0) {
      _go(1);
    } else {
      showSpaceView(context, studio: _index == 2);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sandbox = ref.watch(appModeProvider) == AppMode.demoSandbox;
    final scene = _scenes[_index];
    final reduced = MediaQuery.disableAnimationsOf(context);
    return Scaffold(
      backgroundColor: RitmaColors.obsidian,
      body: CallbackShortcuts(
        bindings: {
          for (final key in [
            LogicalKeyboardKey.arrowRight,
            LogicalKeyboardKey.arrowDown,
            LogicalKeyboardKey.pageDown,
          ])
            SingleActivator(key): () => _go(_index + 1),
          for (final key in [
            LogicalKeyboardKey.arrowLeft,
            LogicalKeyboardKey.arrowUp,
            LogicalKeyboardKey.pageUp,
          ])
            SingleActivator(key): () => _go(_index - 1),
        },
        child: Focus(
          autofocus: true,
          child: Listener(
            onPointerSignal: _wheel,
            child: GestureDetector(
              onVerticalDragStart: (_) => _distance = 0,
              onVerticalDragUpdate: (d) => _distance += d.delta.dy,
              onVerticalDragEnd: _endDrag,
              onHorizontalDragStart: (_) => _distance = 0,
              onHorizontalDragUpdate: (d) => _distance += d.delta.dx,
              onHorizontalDragEnd: _endDrag,
              child: LayoutBuilder(
                builder: (context, box) {
                  final w = box.maxWidth, h = box.maxHeight;
                  final portrait = w / h < 1;
                  final compact =
                      w < 840 ||
                      h < 510 ||
                      MediaQuery.textScalerOf(context).scale(14) > 19;
                  final gutter = math.min(w * (compact ? .06 : .055), 108.0);
                  return Stack(
                    fit: StackFit.expand,
                    children: [
                      _background(portrait, reduced),
                      if (!portrait)
                        const DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                Color(0xB0090A09),
                                Color(0x63060504),
                                Colors.transparent,
                              ],
                              stops: [0, .36, .68],
                            ),
                          ),
                        ),
                      DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [
                              Colors.black54,
                              Colors.transparent,
                              Colors.black.withValues(
                                alpha: portrait ? .58 : .03,
                              ),
                              Colors.black87,
                            ],
                            stops: [0, .22, portrait ? .56 : .62, 1],
                          ),
                        ),
                      ),
                      SafeArea(
                        child: Padding(
                          padding: EdgeInsets.symmetric(
                            horizontal: gutter,
                            vertical: h < 550 ? 8 : 24,
                          ),
                          child: Column(
                            children: [
                              _header(compact, sandbox, w),
                              Expanded(
                                child: Stack(
                                  children: [
                                    Align(
                                      alignment: portrait
                                          ? const Alignment(-1, .78)
                                          : Alignment.centerLeft,
                                      child: ConstrainedBox(
                                        constraints: BoxConstraints(
                                          maxWidth: portrait ? w : w * .53,
                                          maxHeight: h * .73,
                                        ),
                                        child: FittedBox(
                                          fit: BoxFit.scaleDown,
                                          alignment: Alignment.centerLeft,
                                          child: Reveal(
                                            key: ValueKey(_index),
                                            child: _TourCopy(
                                              index: _index,
                                              width: portrait
                                                  ? math.min(
                                                      w - 2 * gutter,
                                                      510,
                                                    )
                                                  : math.min(w * .49, 740),
                                              onDemo: sandbox ? _tryDemo : null,
                                              action: _action,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                    if (!portrait && _index != 0)
                                      Align(
                                        alignment: _index == 1
                                            ? const Alignment(.61, -.18)
                                            : const Alignment(.19, .21),
                                        child: IconButton.filled(
                                          tooltip: scene.action,
                                          style: IconButton.styleFrom(
                                            backgroundColor: Colors.black45,
                                            foregroundColor: _lime,
                                            side: const BorderSide(
                                              color: Colors.white70,
                                            ),
                                            fixedSize: const Size.square(52),
                                          ),
                                          onPressed: _action,
                                          icon: const Icon(Icons.add),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                              if (h > 440)
                                const Divider(
                                  color: Colors.white30,
                                  height: 32,
                                ),
                              _controls(compact, reduced),
                            ],
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _header(bool compact, bool sandbox, double w) => Row(
    children: [
      RitmaBrand(onPhoto: true, size: compact ? 21 : 28),
      Expanded(
        child: Center(
          child: compact
              ? null
              : FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      for (var i = 0; i < _scenes.length; i++)
                        TextButton(
                          onPressed: () => _go(i),
                          style: TextButton.styleFrom(
                            foregroundColor: i == _index ? _lime : Colors.white,
                            padding: const EdgeInsets.symmetric(horizontal: 18),
                          ),
                          child: Text(_scenes[i].name),
                        ),
                    ],
                  ),
                ),
        ),
      ),
      if (sandbox && w >= 1100 && !compact) ...[
        const Text(
          'DEMO SANDBOX MODE',
          style: TextStyle(
            color: Colors.white,
            fontSize: 10,
            letterSpacing: 1.3,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(width: 18),
      ],
      OutlinedButton.icon(
        onPressed: () => context.go(AppRoutes.signIn),
        style: OutlinedButton.styleFrom(
          shape: const StadiumBorder(),
          side: const BorderSide(color: Colors.white54),
          foregroundColor: Colors.white,
          backgroundColor: Colors.black26,
          padding: EdgeInsets.symmetric(horizontal: compact ? 14 : 22),
        ),
        iconAlignment: IconAlignment.end,
        icon: const Icon(Icons.north_east, size: 17),
        label: const Text('Sign In'),
      ),
    ],
  );

  Widget _controls(bool compact, bool reduced) => Row(
    children: [
      Text(
        '0${_index + 1}',
        style: _small.copyWith(color: _lime, fontSize: 14),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: SizedBox(
          width: compact ? 42 : 108,
          child: TweenAnimationBuilder<double>(
            tween: Tween(end: (_index + 1) / _scenes.length),
            duration: reduced
                ? Duration.zero
                : const Duration(milliseconds: 470),
            curve: Curves.easeOut,
            builder: (context, value, _) => LinearProgressIndicator(
              value: value,
              color: _lime,
              backgroundColor: Colors.white30,
              minHeight: 2,
            ),
          ),
        ),
      ),
      Text(
        _scenes.length.toString().padLeft(2, '0'),
        style: _small.copyWith(color: Colors.white70),
      ),
      const Spacer(),
      if (!compact) ...[
        TextButton.icon(
          onPressed: () => _go(_index + 1),
          style: TextButton.styleFrom(foregroundColor: Colors.white),
          icon: const Icon(Icons.south_rounded, size: 16),
          label: const Text('SCROLL TO EXPLORE', style: _small),
        ),
        const Spacer(),
      ],
      for (final step in [-1, 1])
        Padding(
          padding: const EdgeInsets.only(left: 8),
          child: IconButton.outlined(
            tooltip: step < 0 ? 'Previous space' : 'Next space',
            style: IconButton.styleFrom(
              foregroundColor: Colors.white,
              side: const BorderSide(color: Colors.white54),
              fixedSize: const Size.square(46),
            ),
            onPressed: () => _go(_index + step),
            icon: Icon(
              step < 0 ? Icons.arrow_back_rounded : Icons.arrow_forward_rounded,
              size: 21,
            ),
          ),
        ),
    ],
  );

  Widget _background(bool portrait, bool reduced) => AnimatedSwitcher(
    duration: reduced ? Duration.zero : const Duration(milliseconds: 800),
    layoutBuilder: (child, old) =>
        Stack(fit: StackFit.expand, children: [...old, ?child]),
    transitionBuilder: (child, anim) => FadeTransition(
      opacity: CurvedAnimation(parent: anim, curve: Curves.easeOut),
      child: ScaleTransition(
        scale: Tween<double>(
          begin: 1.12,
          end: 1,
        ).animate(CurvedAnimation(parent: anim, curve: Curves.easeOutCubic)),
        child: child,
      ),
    ),
    child: Image.asset(
      _scenes[_index].photo,
      key: ValueKey(_scenes[_index].photo),
      excludeFromSemantics: true,
      fit: BoxFit.cover,
      alignment: Alignment(portrait ? .48 : .15, -.72),
    ),
  );
}

class _DemoChooser extends StatelessWidget {
  const _DemoChooser();

  @override
  Widget build(BuildContext context) {
    return Dialog(
      insetPadding: const EdgeInsets.all(16),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 480),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  const RitmaBrand(size: 22),
                  const Spacer(),
                  CloseButton(onPressed: () => Navigator.pop(context)),
                ],
              ),
              const SizedBox(height: 16),
              Text(
                'Choose your demo',
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 6),
              const Text(
                'Local sandbox only. Refresh to reset the sample data.',
              ),
              for (final choice in [
                (
                  name: 'Club team',
                  description: 'Owner, manager and instructor tools',
                  image: ClubImages.gym,
                  email: 'owner@ritma.demo',
                ),
                (
                  name: 'Member',
                  description: 'Access pass, classes and bookings',
                  image: ClubImages.studio,
                  email: 'member@ritma.demo',
                ),
              ])
                Padding(
                  padding: const EdgeInsets.only(top: 16),
                  child: ClubPanel(
                    photo: choice.image,
                    padding: 0,
                    child: Material(
                      type: MaterialType.transparency,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(20),
                        onTap: () => Navigator.pop(context, choice.email),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            vertical: 28,
                            horizontal: 18,
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      choice.name,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleLarge
                                          ?.copyWith(color: Colors.white),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      choice.description,
                                      style: const TextStyle(
                                        color: Colors.white,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const Icon(Icons.north_east, color: _lime),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TourCopy extends StatelessWidget {
  const _TourCopy({
    required this.index,
    required this.width,
    required this.onDemo,
    required this.action,
  });
  final int index;
  final double width;
  final VoidCallback? onDemo;
  final VoidCallback action;

  @override
  Widget build(BuildContext context) {
    final scene = _scenes[index];
    final headline = TextStyle(
      fontFamily: 'Anton',
      color: Colors.white,
      fontWeight: FontWeight.w400,
      fontSize: width * (width < 500 ? .232 : .21),
      height: 1.04,
      letterSpacing: -width * .005,
    );
    return SizedBox(
      width: width,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(width: 32, height: 2, color: _lime),
              const SizedBox(width: 12),
              Flexible(child: Text(scene.category, style: _small)),
            ],
          ),
          const SizedBox(height: 20),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  scene.title,
                  textScaler: TextScaler.noScaling,
                  style: headline,
                ),
                Text(
                  scene.accent,
                  textScaler: TextScaler.noScaling,
                  style: headline.copyWith(color: _lime),
                ),
              ],
            ),
          ),
          const SizedBox(height: 22),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 415),
            child: Text(
              scene.description,
              style: TextStyle(
                color: Colors.white.withValues(alpha: .9),
                fontSize: width < 400 ? 15 : 17,
                height: 1.5,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          const SizedBox(height: 28),
          Wrap(
            spacing: 12,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              FilledButton.icon(
                onPressed: action,
                style: FilledButton.styleFrom(
                  backgroundColor: _lime,
                  foregroundColor: RitmaColors.obsidian,
                  shape: const StadiumBorder(),
                  minimumSize: const Size(0, 54),
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                ),
                iconAlignment: IconAlignment.end,
                label: Text(scene.action),
                icon: Icon(
                  index == 0 ? Icons.arrow_forward_rounded : Icons.open_in_full,
                  size: 18,
                ),
              ),
              TextButton.icon(
                onPressed: onDemo ?? () => context.go(AppRoutes.signUp),
                icon: Icon(
                  onDemo != null ? Icons.play_circle_outline : Icons.north_east,
                  size: 21,
                ),
                label: Text(onDemo != null ? 'Try demo' : 'Create account'),
                style: TextButton.styleFrom(foregroundColor: Colors.white),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
