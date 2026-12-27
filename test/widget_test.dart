import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ritma/app/app.dart';
import 'package:ritma/app/router/app_router.dart';
import 'package:ritma/app/router/app_routes.dart';
import 'package:ritma/core/config/app_env.dart';
import 'package:ritma/core/config/app_env_provider.dart';
import 'package:ritma/features/auth/application/auth_providers.dart';
import 'package:ritma/features/auth/domain/auth_session_state.dart';

void main() {
  const unconfiguredEnv = AppEnv(
    environment: AppEnvironment.dev,
    appName: 'RITMA',
    supabaseUrl: '',
    supabaseAnonKey: '',
    enableDebugLogging: false,
    enableDemoMode: false,
  );

  const demoEnv = AppEnv(
    environment: AppEnvironment.dev,
    appName: 'RITMA',
    supabaseUrl: '',
    supabaseAnonKey: '',
    enableDebugLogging: false,
    enableDemoMode: true,
  );

  testWidgets('Hosted preview opens sample workspaces without a cloud client', (
    tester,
  ) async {
    const cloud = AppEnv(
      environment: AppEnvironment.dev,
      appName: 'RITMA',
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'anon-key',
      enableDebugLogging: false,
      enableDemoMode: false,
    );
    expect(cloud.forWebEntry(Uri.parse('/auth/sign-in')), same(cloud));
    final preview = cloud.forWebEntry(Uri.parse('https://example.org/demo'));
    expect(preview.hasSupabaseConfig, isFalse);
    expect(preview.supabaseAnonKey, isEmpty);
    final container = ProviderContainer(
      overrides: [appEnvProvider.overrideWithValue(preview)],
    );
    addTearDown(container.dispose);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(360, 740);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    tester.binding.platformDispatcher.defaultRouteNameTestValue = '/demo';
    addTearDown(
      tester.binding.platformDispatcher.clearDefaultRouteNameTestValue,
    );
    await tester.pumpWidget(
      UncontrolledProviderScope(container: container, child: const RitmaApp()),
    );
    await tester.pumpAndSettle();
    expect(container.read(appModeProvider), AppMode.demoSandbox);
    expect(find.text('Choose your demo'), findsOneWidget);
    await tester.tap(find.text('Member'));
    await tester.pumpAndSettle();
    expect(find.text('Digital Access Pass'), findsOneWidget);
    expect(find.byTooltip('Exit demo and sign in'), findsOneWidget);
  });

  testWidgets('Unconfigured env routes honestly to BackendSetupScreen', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [appEnvProvider.overrideWithValue(unconfiguredEnv)],
        child: const RitmaApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Configuration Required'), findsOneWidget);
    expect(find.text('RITMA'), findsOneWidget);
  });

  testWidgets(
    'Demo Sandbox supports multi-role context switching, surface isolation, dark theme, and 1.5x text scale',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(1280, 800));
      addTearDown(() => tester.binding.setSurfaceSize(null));

      final container = ProviderContainer(
        overrides: [appEnvProvider.overrideWithValue(demoEnv)],
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const MediaQuery(
            data: MediaQueryData(
              size: Size(1280, 800),
              textScaler: TextScaler.linear(1.5),
            ),
            child: RitmaApp(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // The tour provides direct access to the sign-in form.
      expect(find.text('Explore spaces'), findsOneWidget);
      await tester.tap(find.text('Sign In'));
      await tester.pumpAndSettle();
      expect(find.text('Sign In'), findsOneWidget);
      expect(find.textContaining('DEMO SANDBOX MODE'), findsOneWidget);

      // Quick-fill multi-role owner account and sign in
      await tester.tap(find.text('Multi-Role Owner'));
      await tester.pump();
      await tester.tap(find.text('Sign In'));
      await tester.pumpAndSettle();

      // Lands on WorkspacePickerScreen showing both Operations and Member contexts
      expect(find.text('Operations Workspaces'), findsOneWidget);
      expect(find.text('Member Passes'), findsOneWidget);

      // Select Organization Owner -> routes to Operations Dashboard
      await tester.tap(find.text('Organization Owner'));
      await tester.pumpAndSettle();
      expect(find.text('Operations Console'), findsOneWidget);
      expect(find.text('Dashboard'), findsOneWidget);
      expect(find.text('Check-In'), findsOneWidget);
      expect(find.text('Members'), findsOneWidget);

      // Switch to Fitness Instructor -> hides Dashboard & Members tabs
      final authed =
          container.read(authControllerProvider).asData?.value
              as AuthenticatedSession;
      final instructorWs = authed.workspaces.firstWhere(
        (w) => w.roleCode == 'instructor',
      );
      container.read(activeWorkspaceProvider.notifier).select(instructorWs);
      await tester.pumpAndSettle();
      expect(find.text('Schedules & Live Roster'), findsOneWidget);
      expect(find.text('Dashboard'), findsNothing);
      expect(find.text('Members'), findsNothing);

      // Switch to Fitness Member -> enters MemberShell & enforces cross-surface guard
      final memberWs = authed.workspaces.firstWhere(
        (w) => w.roleCode == 'member',
      );
      container.read(activeWorkspaceProvider.notifier).select(memberWs);
      await tester.pumpAndSettle();
      expect(find.text('Digital Access Pass'), findsOneWidget);

      // Member attempting /ops/dashboard is redirected back to /member/home
      container.read(appRouterProvider).go(AppRoutes.opsDashboard);
      await tester.pumpAndSettle();
      expect(find.text('Digital Access Pass'), findsOneWidget);
    },
  );

  testWidgets(
    'Club navigation keeps filters and switches role across layouts',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(1366, 768);
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [appEnvProvider.overrideWithValue(demoEnv)],
          child: const RitmaApp(),
        ),
      );
      await tester.pumpAndSettle();
      Future<void> open(Finder button) async {
        await tester.ensureVisible(button);
        await tester.tap(button);
        await tester.pumpAndSettle();
      }

      await open(find.text('Try demo'));
      await open(find.text('Club team'));
      await open(find.text('Organization Owner'));
      await open(find.text('30 Days'));
      expect(find.text('Net Revenue (30d)'), findsOneWidget);
      await open(find.text('Check-In'));
      expect(find.text('Front-Desk Facility Check-In'), findsOneWidget);
      await open(find.text('Schedule'));
      expect(find.text('Schedules & Live Roster'), findsOneWidget);
      await open(find.text('Members').first);
      expect(find.text('Member Directory'), findsOneWidget);
      await open(find.byTooltip('Switch to light theme'));
      tester.view.physicalSize = const Size(740, 820);
      await tester.pumpAndSettle();
      await open(find.byTooltip('Settings'));
      expect(find.text('Identity & Contact'), findsOneWidget);
      tester.view.physicalSize = const Size(360, 780);
      await tester.pumpAndSettle();
      await open(find.text('Dashboard'));
      expect(find.text('Net Revenue (30d)'), findsOneWidget);
      await open(find.text('Members').last);
      final search = find.byType(TextField);
      await tester.showKeyboard(search);
      tester.view.viewInsets = const FakeViewPadding(bottom: 324);
      addTearDown(tester.view.resetViewInsets);
      await tester.pumpAndSettle();
      expect(search.hitTestable(), findsOneWidget);
      tester.view.resetViewInsets();
      tester.testTextInput.hide();
      await tester.pumpAndSettle();
      expect(find.text('Payments').hitTestable(), findsOneWidget);
      await open(find.text('Payments'));
      expect(find.text('Payments Ledger'), findsOneWidget);
      await open(find.text('Packages'));
      expect(
        find.text('Commercial Packages & Entitlement Rules'),
        findsOneWidget,
      );
      await open(find.byTooltip('Switch Workspace'));
      expect(find.text('Member Passes'), findsOneWidget);
      await open(find.text('Fitness Member'));
      expect(find.text('Digital Access Pass'), findsOneWidget);
      await open(find.text('Schedule'));
      expect(find.text('Class Schedule'), findsOneWidget);
      await open(find.text('Bookings'));
      expect(find.text('My Bookings'), findsOneWidget);
      await open(find.text('Profile'));
      expect(find.text('Identity & Contact'), findsOneWidget);
    },
  );

  testWidgets(
    'Tour on a phone opens both views and keeps the member route available',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(360, 740));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await tester.pumpWidget(
        ProviderScope(
          overrides: [appEnvProvider.overrideWithValue(demoEnv)],
          child: const RitmaApp(),
        ),
      );
      await tester.pumpAndSettle();
      Future<void> tapText(String label) async {
        await tester.tap(find.text(label));
        await tester.pumpAndSettle();
      }

      await tapText('Explore spaces');
      await tapText('View equipment');
      expect(find.text('At the rack'), findsOneWidget);
      await tapText('Room view');
      expect(find.text('Gym floor'), findsOneWidget);
      await tester.tap(find.byTooltip('Close preview'));
      await tester.pumpAndSettle();
      await tester.dragFrom(const Offset(180, 224), const Offset(0, -160));
      await tester.pumpAndSettle();
      await tapText('View from reformer');
      expect(find.text('From the reformer'), findsOneWidget);
      await tester.tap(find.byTooltip('Close preview'));
      await tester.pumpAndSettle();
      await tapText('Try demo');
      await tapText('Member');
      expect(find.text('Digital Access Pass'), findsOneWidget);
      await tapText('Schedule');
      expect(find.text('Class Schedule'), findsOneWidget);
      expect(find.text('Book Class'), findsWidgets);
      await tester.tap(find.text('Space preview').first);
      await tester.pumpAndSettle();
      expect(find.text('From the reformer'), findsOneWidget);
      await tester.tap(find.byTooltip('Close preview'));
      await tester.pumpAndSettle();
      expect(find.text('Book Class'), findsWidgets);
    },
  );

  testWidgets(
    'Wheel input scrubs the walk continuously in both directions and interrupts a guided walk',
    (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [appEnvProvider.overrideWithValue(demoEnv)],
          child: const RitmaApp(),
        ),
      );
      await tester.pumpAndSettle();
      double position() => tester
          .widget<LinearProgressIndicator>(find.byType(LinearProgressIndicator))
          .value!;
      Future<void> signal(double delta) async {
        await tester.sendEventToBinding(
          PointerScrollEvent(
            position: const Offset(240, 215),
            scrollDelta: Offset(0, delta),
          ),
        );
      }

      Future<void> wheel(double delta) async {
        await signal(delta);
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 600));
        await tester.pumpAndSettle();
      }

      final start = position();
      await wheel(100);
      final tick = position();
      expect(tick, greaterThan(start));
      expect(tick, lessThan(.2));
      await wheel(100);
      final secondTick = position();
      expect(secondTick, greaterThan(tick));
      await wheel(100);
      expect(position(), greaterThan(secondTick));
      await wheel(-100);
      expect(position(), closeTo(secondTick, .001));
      // The last step toward the entrance settles onto the opening panel.
      await wheel(-100);
      expect(position(), start);
      await tester.tap(find.text('Explore spaces'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1400));
      final midway = position();
      expect(midway, inInclusiveRange(.15, .45));
      await wheel(-100);
      expect(position(), lessThan(midway));
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      final floor = position();
      await wheel(100);
      expect(position(), greaterThan(floor));
      await wheel(100);
      expect(position(), greaterThan(floor + .04));
      // Multiple events in a single display frame must preserve the distance.
      final beforeBurst = position();
      await signal(100);
      await signal(100);
      await signal(100);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 80));
      final moving = position();
      expect(moving, greaterThan(beforeBurst + .05));
      await signal(-50);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));
      await tester.pumpAndSettle();
      expect(position(), lessThan(moving));
    },
  );

  testWidgets('Play tour pauses in place, resumes and yields to touch', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      ProviderScope(
        overrides: [appEnvProvider.overrideWithValue(demoEnv)],
        child: const RitmaApp(),
      ),
    );
    await tester.pumpAndSettle();
    double progress() => tester
        .widget<LinearProgressIndicator>(find.byType(LinearProgressIndicator))
        .value!;
    Future<void> toggle(String label) async {
      await tester.tap(find.byTooltip(label));
      await tester.pump();
    }

    await toggle('Play tour');
    await tester.pump(const Duration(milliseconds: 1500));
    final midway = progress();
    expect(midway, inExclusiveRange(.04, .2));
    await toggle('Pause tour');
    await tester.pump(const Duration(seconds: 10));
    expect(progress(), midway);
    await toggle('Play tour');
    await tester.pump(const Duration(seconds: 7));
    await tester.pump();
    expect(find.text('View equipment'), findsOneWidget);
    await toggle('Pause tour');
    await tester.pump(const Duration(seconds: 5));
    expect(progress(), closeTo(.52, .001));
    await toggle('Play tour');
    await tester.pump(const Duration(seconds: 2));
    final moving = progress();
    await tester.dragFrom(const Offset(180, 240), const Offset(0, 65));
    await tester.pumpAndSettle();
    expect(progress(), lessThan(moving));
    expect(find.byTooltip('Play tour'), findsOneWidget);
    await toggle('Play tour');
    await tester.pump(const Duration(seconds: 7));
    await tester.pumpAndSettle();
    expect(progress(), 1);
    expect(find.byTooltip('Play tour'), findsOneWidget);
  });

  testWidgets('Guided tour waits on the gym floor and ends at the studio', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(1366, 768));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      ProviderScope(
        overrides: [appEnvProvider.overrideWithValue(demoEnv)],
        child: const RitmaApp(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Play tour'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 7));
    await tester.pump(const Duration(seconds: 2));
    expect(find.text('View equipment'), findsOneWidget);
    expect(find.text('Pause tour'), findsOneWidget);
    await tester.pump(const Duration(seconds: 2));
    await tester.pump(const Duration(seconds: 7));
    await tester.pumpAndSettle();
    expect(find.text('View from reformer'), findsOneWidget);
    expect(find.text('Play tour'), findsOneWidget);
  });

  testWidgets('Phone registration keeps fields usable with the keyboard open', (
    tester,
  ) async {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(360, 740);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetViewInsets);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [appEnvProvider.overrideWithValue(demoEnv)],
        child: const RitmaApp(),
      ),
    );
    await tester.pumpAndSettle();
    Future<void> open(Finder target) async {
      await tester.ensureVisible(target);
      await tester.tap(target);
      await tester.pumpAndSettle();
    }

    await open(find.text('Sign In'));
    await open(find.text('Create Account'));
    expect(find.text('Join RITMA'), findsOneWidget);
    final password = find.byType(TextField).last;
    await tester.enterText(password, 'abc');
    tester.view.viewInsets = const FakeViewPadding(bottom: 300);
    await tester.pumpAndSettle();
    await open(find.byTooltip('Show password'));
    expect(tester.widget<TextField>(password).obscureText, isFalse);
    await open(find.text('Create Account'));
    expect(find.text('Minimum 6 characters required.'), findsOneWidget);
    expect(find.text('Enter your full name.'), findsOneWidget);
    expect(find.text('Enter a valid email.'), findsOneWidget);
    tester.view.resetViewInsets();
    await tester.pumpAndSettle();
    await open(find.text('Back to Sign In'));
    expect(find.text('Welcome back'), findsOneWidget);
  });

  testWidgets(
    'Keyboard navigation and auth links work at tablet width with reduced motion',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(840, 620));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      tester.binding.platformDispatcher.accessibilityFeaturesTestValue =
          const FakeAccessibilityFeatures(disableAnimations: true);
      addTearDown(
        tester.binding.platformDispatcher.clearAccessibilityFeaturesTestValue,
      );
      await tester.pumpWidget(
        ProviderScope(
          overrides: [appEnvProvider.overrideWithValue(demoEnv)],
          child: const RitmaApp(),
        ),
      );
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(find.text('View equipment'), findsOneWidget);
      expect(find.text('Play tour'), findsNothing);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
      await tester.pumpAndSettle();
      expect(find.text('Explore spaces'), findsOneWidget);
      await tester.tap(find.text('Sign In'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Forgot password?'));
      await tester.pumpAndSettle();
      expect(find.text('Password Recovery'), findsOneWidget);
      await tester.tap(find.byTooltip('Back to Sign In'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Create Account'));
      await tester.pumpAndSettle();
      expect(find.text('Join RITMA'), findsOneWidget);
      await tester.tap(find.byTooltip('Back to Sign In'));
      await tester.pumpAndSettle();
      expect(find.text('Sign In'), findsOneWidget);
    },
  );

  testWidgets('Dark theme renders SignInScreen cleanly without overflow', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [appEnvProvider.overrideWithValue(demoEnv)],
        child: const MediaQuery(
          data: MediaQueryData(
            platformBrightness: Brightness.dark,
            textScaler: TextScaler.linear(1.5),
          ),
          child: RitmaApp(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Sign In'));
    await tester.pumpAndSettle();
    expect(find.text('RITMA'), findsOneWidget);
    expect(find.text('Sign In'), findsOneWidget);
  });
}
