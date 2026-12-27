import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/router/app_routes.dart';
import '../../../app/url_strategy_stub.dart'
    if (dart.library.js_interop) '../../../app/url_strategy_web.dart';
import '../../../core/config/app_env_provider.dart';
import '../../../core/theme/ritma_colors.dart';
import '../../../core/widgets/ritma_brand.dart';
import '../../../core/widgets/space_view.dart';
import '../application/auth_providers.dart';
import 'walk_view_stub.dart' if (dart.library.js_interop) 'walk_view_web.dart';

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

class _ClubTourState extends ConsumerState<ClubTour>
    with SingleTickerProviderStateMixin {
  // Whole numbers are stops, fractional values are positions on the same path.
  late final _travel = AnimationController(vsync: this, upperBound: 2)
    ..addListener(_trackStop);
  double _target = 0;
  double _dragOrigin = 0;
  double _distance = 0;
  bool _guided = false;
  bool _playing = false;
  Timer? _hold;
  int _index = 0;
  Timer? _settle;
  int? _wheelFrame;
  double _pendingScroll = 0;

  void _cancelWheel() {
    final id = _wheelFrame;
    if (id != null) WidgetsBinding.instance.cancelFrameCallbackWithId(id);
    _wheelFrame = null;
    _pendingScroll = 0;
  }

  Duration? _lastReducedScroll;

  @override
  void dispose() {
    _hold?.cancel();
    _settle?.cancel();
    _cancelWheel();
    _travel.dispose();
    super.dispose();
  }

  void _trackStop() {
    final nearest = _travel.value.round();
    if (_index != nearest) setState(() => _index = nearest);
  }

  void _stopTour() {
    if (!_playing) return;
    _hold?.cancel();
    _travel.stop();
    _target = _travel.value;
    _guided = false;
    setState(() => _playing = false);
  }

  void _toggleTour() {
    if (_playing) {
      _stopTour();
      return;
    }
    _settle?.cancel();
    _cancelWheel();
    if (_travel.value >= 2) _travel.value = 0;
    setState(() => _playing = true);
    _playLeg();
  }

  // Share one controller with manual input. TickerFuture.then only runs
  // for completed legs, so a pause or a scrub cannot resume an old tour.
  void _playLeg() {
    _guided = true;
    _target = _travel.value < 1 ? 1 : 2;
    final distance = _target - _travel.value;
    _travel
        .animateTo(
          _target,
          duration: Duration(milliseconds: (distance * 6700).round()),
          curve: Curves.easeInOutSine,
        )
        .then<void>((_) {
          if (!mounted || !_playing) return;
          if (_travel.value >= 2) {
            _stopTour();
          } else {
            _hold = Timer(const Duration(seconds: 3), _playLeg);
          }
        });
  }

  @override
  void initState() {
    super.initState();
    if (ref.read(appEnvProvider).localPreview) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _tryDemo();
      });
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_playing && MediaQuery.disableAnimationsOf(context)) {
      _stopTour();
      _travel.value = _target = _travel.value.roundToDouble();
    }
  }

  void _move(double target, {bool guided = false}) {
    _stopTour();
    _settle?.cancel();
    _cancelWheel();
    _guided = guided;
    _target = target.clamp(0.0, 2.0);
    if (MediaQuery.disableAnimationsOf(context)) {
      _travel.value = _target.roundToDouble();
      return;
    }
    final distance = (_target - _travel.value).abs();
    final duration = guided ? (500 + distance * 2750).round() : 180;
    _travel.animateTo(
      _target,
      duration: Duration(milliseconds: duration),
      curve: guided ? Curves.easeInOutSine : Curves.easeOutCubic,
    );
  }

  void _go(int target) =>
      _move((target % _scenes.length).toDouble(), guided: true);

  void _step(int direction) {
    final p = _travel.value;
    _go(direction > 0 ? (p + .04).floor() + 1 : (p - .04).ceil() - 1);
  }

  void _wheel(PointerSignalEvent event) {
    if (event is! PointerScrollEvent || event.scrollDelta.dy == 0) return;
    _stopTour();
    final delta = event.scrollDelta.dy;
    if (MediaQuery.disableAnimationsOf(context)) {
      final last = _lastReducedScroll;
      if (last == null ||
          event.timeStamp - last > const Duration(milliseconds: 350)) {
        _lastReducedScroll = event.timeStamp;
        _move(_index + delta.sign);
      }
      return;
    }
    // Merge trackpad bursts into one update per frame. Reverse from the
    // visible position so momentum never carries the user the wrong way.
    _settle?.cancel();
    if (_pendingScroll * delta < 0) _pendingScroll = 0;
    _pendingScroll += (delta / 1460).clamp(-.19, .19);
    _wheelFrame ??= WidgetsBinding.instance.scheduleFrameCallback((_) {
      _wheelFrame = null;
      if (!mounted) return;
      final step = _pendingScroll;
      final reversing = (_target - _travel.value) * step < 0;
      final origin = _guided || reversing ? _travel.value : _target;
      _move(origin + step);
      _settle = Timer(
        const Duration(milliseconds: 210),
        () => _snapNearby(step),
      );
    });
  }

  void _snapNearby(double direction) {
    if (!mounted) return;
    final nearest = _target.roundToDouble();
    // Never pull a slow wheel gesture back to a stop it just left.
    if ((nearest - _target) * direction > 0 &&
        (_target - nearest).abs() < .085) {
      _move(nearest);
    }
  }

  void _beginDrag(DragStartDetails details) {
    _stopTour();
    _settle?.cancel();
    _cancelWheel();
    _travel.stop();
    _distance = 0;
    _dragOrigin = _target = _travel.value;
    _guided = false;
  }

  void _drag(DragUpdateDetails details) {
    _distance -= details.primaryDelta ?? 0;
    if (!MediaQuery.disableAnimationsOf(context)) {
      final extent = MediaQuery.sizeOf(context).shortestSide.clamp(380, 840);
      _target = (_dragOrigin + _distance / extent).clamp(0.0, 2.0);
      _travel.value = _target;
    }
  }

  void _endDrag(DragEndDetails details) {
    final speed = -(details.primaryVelocity ?? 0);
    final motion = speed.abs() > 320 ? speed : _distance;
    if (MediaQuery.disableAnimationsOf(context)) {
      if (motion.abs() > 32) _move(_index + motion.sign);
    } else if (speed.abs() > 450 || _distance.abs() >= 140) {
      final stop = motion > 0
          ? (_dragOrigin + .045).floor() + 1
          : (_dragOrigin - .045).ceil() - 1;
      if ((stop - _travel.value) * motion > 0) {
        _move(stop.toDouble(), guided: true);
      } else {
        _snapNearby(motion);
      }
    } else {
      _snapNearby(_distance);
    }
  }

  Widget _atStop(Widget child) => AnimatedBuilder(
    animation: _travel,
    child: child,
    builder: (context, child) {
      final p = _travel.value;
      final distance = (p - p.round()).abs();
      final opacity =
          1 -
          Curves.easeInOut.transform(
            (distance / (p < .5 ? .066 : .18)).clamp(0.0, 1.0),
          );
      return IgnorePointer(
        ignoring: opacity < .35,
        child: Opacity(opacity: opacity, child: child),
      );
    },
  );

  Future<void> _tryDemo() async {
    _stopTour();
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
    _stopTour();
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
    final liveTour = kIsWeb && !reduced;
    final marker = _index == 1
        ? Alignment(liveTour ? .48 : .61, -.18)
        : Alignment(liveTour ? .49 : .19, .21);
    return Scaffold(
      backgroundColor: RitmaColors.obsidian,
      body: CallbackShortcuts(
        bindings: {
          for (final key in [
            LogicalKeyboardKey.arrowRight,
            LogicalKeyboardKey.arrowDown,
            LogicalKeyboardKey.pageDown,
          ])
            SingleActivator(key): () => _step(1),
          for (final key in [
            LogicalKeyboardKey.arrowLeft,
            LogicalKeyboardKey.arrowUp,
            LogicalKeyboardKey.pageUp,
          ])
            SingleActivator(key): () => _step(-1),
        },
        child: Focus(
          autofocus: true,
          child: Listener(
            onPointerSignal: _wheel,
            behavior: HitTestBehavior.opaque,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onVerticalDragStart: _beginDrag,
              onVerticalDragUpdate: _drag,
              onVerticalDragEnd: _endDrag,
              onHorizontalDragStart: _beginDrag,
              onHorizontalDragUpdate: _drag,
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
                        _atStop(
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
                                alpha: portrait ? .13 : .03,
                              ),
                              Colors.black87,
                            ],
                            stops: [0, .22, portrait ? .56 : .62, 1],
                          ),
                        ),
                      ),
                      if (portrait)
                        _atStop(
                          const DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: [
                                  Colors.transparent,
                                  Color(0x95000000),
                                  Color(0xAE000000),
                                ],
                                stops: [.26, .61, 1],
                              ),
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
                                child: _atStop(
                                  Stack(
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
                                                onDemo: sandbox
                                                    ? _tryDemo
                                                    : null,
                                                action: _action,
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                      if (!portrait && _index != 0)
                                        Align(
                                          alignment: marker,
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
                              ),
                              if (h > 440)
                                const Divider(
                                  color: Colors.white30,
                                  height: 32,
                                ),
                              _controls(compact, w, reduced),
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
        onPressed: ref.read(appEnvProvider).localPreview
            ? openCloudLogin
            : () => context.go(AppRoutes.signIn),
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

  Widget _controls(bool compact, double width, bool reduced) => Row(
    children: [
      Text(
        '0${_index + 1}',
        style: _small.copyWith(color: _lime, fontSize: 14),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: SizedBox(
          width: compact ? (width < 380 ? 26 : 42) : 108,
          child: AnimatedBuilder(
            animation: _travel,
            builder: (context, _) => LinearProgressIndicator(
              value: .04 + .96 * _travel.value / 2,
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
      if (!compact) const Spacer(),
      if (compact &&
          width >= 380 &&
          MediaQuery.textScalerOf(context).scale(10) <= 12 &&
          !MediaQuery.disableAnimationsOf(context)) ...[
        Expanded(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    _index == 2 ? Icons.south : Icons.north,
                    size: 14,
                    color: _lime,
                  ),
                  const SizedBox(width: 5),
                  Text('SWIPE', style: _small.copyWith(fontSize: 10)),
                ],
              ),
            ),
          ),
        ),
      ] else if (compact)
        const Spacer(),
      if (!compact) ...[
        TextButton.icon(
          onPressed: () => _step(1),
          style: TextButton.styleFrom(foregroundColor: Colors.white),
          icon: const Icon(Icons.south_rounded, size: 16),
          label: const Text('SCROLL TO WALK', style: _small),
        ),
        const Spacer(),
      ],
      if (!reduced && (width >= 340 || _playing))
        if (compact)
          IconButton(
            onPressed: _toggleTour,
            tooltip: _playing ? 'Pause tour' : 'Play tour',
            color: _lime,
            icon: Icon(
              _playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
            ),
          )
        else
          TextButton.icon(
            onPressed: _toggleTour,
            style: TextButton.styleFrom(foregroundColor: Colors.white),
            icon: Icon(
              _playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
              color: _lime,
            ),
            label: Text(_playing ? 'Pause tour' : 'Play tour'),
          ),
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
            onPressed: () => _step(step),
            icon: Icon(
              step < 0 ? Icons.arrow_back_rounded : Icons.arrow_forward_rounded,
              size: 21,
            ),
          ),
        ),
    ],
  );

  Widget _background(bool portrait, bool reduced) {
    final image = Image.asset(
      _scenes[_index].photo,
      excludeFromSemantics: true,
      fit: BoxFit.cover,
      alignment: Alignment(portrait ? .48 : .15, -.72),
    );
    if (reduced) return image;
    return Stack(
      fit: StackFit.expand,
      children: [
        WalkView(
          progress: _travel,
          fallback: _PhotoWalk(progress: _travel, portrait: portrait),
        ),
        _CampaignCover(progress: _travel, portrait: portrait),
      ],
    );
  }
}

/// A single campaign print at rest, with the club already rendering behind it.
/// The cut follows the slant of the RITMA mark and never crosses the face.
class _CampaignCover extends StatelessWidget {
  const _CampaignCover({required this.progress, required this.portrait});
  final Animation<double> progress;
  final bool portrait;

  @override
  Widget build(BuildContext context) {
    final photo = Image.asset(
      ClubImages.training,
      fit: BoxFit.cover,
      excludeFromSemantics: true,
      alignment: Alignment(portrait ? .31 : .14, -.72),
      frameBuilder: (context, child, frame, _) =>
          frame == null ? const ColoredBox(color: RitmaColors.obsidian) : child,
      errorBuilder: (_, _, _) => const SizedBox.shrink(),
    );
    return AnimatedBuilder(
      animation: progress,
      child: photo,
      builder: (context, child) {
        final p = progress.value;
        if (p >= .205) return const SizedBox.shrink();
        if (p <= 0) return child!;
        final t = Curves.easeInOutSine.transform(p / .205);
        return LayoutBuilder(
          builder: (context, box) {
            final size = box.biggest;
            final slant = math.min(size.height * .16, size.width * .13);
            final split = size.width * (portrait ? .38 : .5);
            final edge = Curves.easeOut.transform((p / .05).clamp(0.0, 1.0));
            return Stack(
              clipBehavior: Clip.hardEdge,
              fit: StackFit.expand,
              children: [
                for (final side in [-1, 1])
                  Transform.translate(
                    offset: Offset(
                      side *
                          t *
                          ((side < 0 ? split : size.width - split) + slant + 4),
                      0,
                    ),
                    child: ClipPath(
                      clipper: _CampaignCut(side, split, slant),
                      child: CustomPaint(
                        foregroundPainter: _CutLight(side, split, slant, edge),
                        child: Transform.scale(
                          scale: 1 + .075 * t,
                          child: child,
                        ),
                      ),
                    ),
                  ),
              ],
            );
          },
        );
      },
    );
  }
}

class _CampaignCut extends CustomClipper<Path> {
  const _CampaignCut(this.side, this.split, this.slant);
  final int side;
  final double split, slant;

  @override
  Path getClip(Size size) {
    final outer = side < 0 ? 0.0 : size.width;
    return Path()
      ..moveTo(outer, 0)
      ..lineTo(split + slant, 0)
      ..lineTo(split - slant, size.height)
      ..lineTo(outer, size.height)
      ..close();
  }

  @override
  bool shouldReclip(_CampaignCut old) =>
      side != old.side || split != old.split || slant != old.slant;
}

class _CutLight extends CustomPainter {
  const _CutLight(this.side, this.split, this.slant, this.strength);
  final int side;
  final double split, slant, strength;

  @override
  void paint(Canvas canvas, Size size) {
    final a = Offset(split + slant, 0);
    final b = Offset(split - slant, size.height);
    final spread = math.min(56.0, size.width * .08);
    final normal = Offset(size.height, 2 * slant);
    final inner = normal * (side * spread / normal.distance);
    final paint = Paint()
      ..shader = ui.Gradient.linear(
        a,
        a + inner,
        [
          const Color(0xffffe4a8).withValues(alpha: .75 * strength),
          const Color(0xfff5a44e).withValues(alpha: .19 * strength),
          Colors.transparent,
        ],
        const [0, .11, 1],
      );
    canvas.drawRect(Offset.zero & size, paint);
    canvas.drawLine(
      a,
      b,
      Paint()
        ..strokeWidth = 3
        ..color = const Color(0xffffebbf).withValues(alpha: strength),
    );
  }

  @override
  bool shouldRepaint(_CutLight old) =>
      strength != old.strength ||
      side != old.side ||
      split != old.split ||
      slant != old.slant;
}

/// Lightweight fallback for non-web builds and devices without WebGL2.
class _PhotoWalk extends StatelessWidget {
  const _PhotoWalk({required this.progress, required this.portrait});
  final Animation<double> progress;
  final bool portrait;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: progress,
    builder: (context, _) {
      final p = progress.value;
      final transition = Curves.easeInOut.transform(
        ((p - 1.25) / .38).clamp(0.0, 1.0),
      );
      return Stack(
        fit: StackFit.expand,
        children: [
          if (transition < 1)
            Image.asset(
              ClubImages.gym,
              fit: BoxFit.cover,
              alignment: Alignment(portrait ? .48 : .15, 0),
            ),
          if (transition > 0)
            ClipRect(
              clipper: _Opening(transition),
              child: Image.asset(
                ClubImages.studio,
                fit: BoxFit.cover,
                alignment: Alignment(portrait ? .48 : .15, 0),
              ),
            ),
          CustomPaint(painter: _PortalPainter(p)),
        ],
      );
    },
  );
}

class _Opening extends CustomClipper<Rect> {
  const _Opening(this.amount);
  final double amount;
  @override
  Rect getClip(Size size) => Rect.fromCenter(
    center: size.center(Offset.zero),
    width: size.width * amount,
    height: size.height,
  );
  @override
  bool shouldReclip(_Opening oldClipper) => oldClipper.amount != amount;
}

class _PortalPainter extends CustomPainter {
  const _PortalPainter(this.p);
  final double p;
  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final t = p < 1 ? p : p - 1;
    final alpha = (t / .24).clamp(0.0, 1.0);
    final paint = Paint();
    for (var i = 0; i < 3; i++) {
      final depth = .46 + i * .24 - t;
      if (depth <= 0) continue;
      final halfWidth = size.width * .21 / depth;
      if (halfWidth >= center.dx) continue;
      for (final side in [-1, 1]) {
        final edge = center.dx + side * halfWidth;
        final rect = Rect.fromLTRB(
          edge - halfWidth * .08,
          0,
          edge + halfWidth * .08,
          size.height,
        );
        paint.color = const Color(0xff201b16).withValues(alpha: alpha);
        canvas.drawRect(rect, paint);
        paint.color = const Color(0xffffd796).withValues(alpha: alpha);
        paint.strokeWidth = 1 / depth;
        canvas.drawLine(Offset(edge, 0), Offset(edge, size.height), paint);
      }
    }
  }

  @override
  bool shouldRepaint(_PortalPainter oldDelegate) => oldDelegate.p != p;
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
