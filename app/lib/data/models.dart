/// 서버 /api/v1/me/status 응답 (Views.PatientStatus)
class Infusion {
  final int id, channel, dripSet;
  final String drugName, status, color;
  final double volumeMl;
  final double? remainingPct, rxRateMlh, remainingMl, flowMlh;
  final DateTime? etaAt;
  final String? phase, fsm, label;

  Infusion.fromJson(Map<String, dynamic> j)
    : id = j['id'],
      channel = j['channel'],
      dripSet = j['dripSet'] ?? 20,
      drugName = j['drugName'] ?? '',
      status = j['status'] ?? '',
      color = j['color'] ?? 'GRAY',
      volumeMl = (j['volumeMl'] as num?)?.toDouble() ?? 0,
      remainingPct = _percent(j['remainingPct']),
      rxRateMlh = (j['rxRateMlh'] as num?)?.toDouble(),
      remainingMl = (j['remainingMl'] as num?)?.toDouble(),
      flowMlh = (j['flowMlh'] as num?)?.toDouble(),
      etaAt = DateTime.tryParse(j['etaAt'] ?? ''),
      phase = j['phase'],
      fsm = j['fsm'],
      label = j['label'];

  // 서버는 잔량을 알 수 없을 때 -1을 보낸다. 실측 0%와 구분한다.
  static double? _percent(num? value) =>
      value != null && value >= 0 && value <= 100 ? value.toDouble() : null;

  bool get active => status == 'PRESCRIBED' || status == 'RUNNING' || status == 'PAUSED';
  bool get urgent => color == 'RED' || fsm == 'ALARM';

  bool get measured =>
      status == 'RUNNING' &&
      phase == 'MONITOR' &&
      remainingPct != null &&
      remainingMl != null &&
      remainingMl!.isFinite &&
      remainingMl! >= 0;

  /// 단일 CNN 판정은 확정 경보가 아니다. 흐름이 불확실하면 예상도 보류한다.
  bool get checkingFlow => (fsm != null && fsm != 'MONITOR') || label == 'FREE_FLOW' || label == 'OCCLUSION';

  DateTime? estimateAt(DateTime now) {
    if (!measured ||
        color == 'GRAY' ||
        checkingFlow ||
        flowMlh == null ||
        !flowMlh!.isFinite ||
        flowMlh! <= 0 ||
        remainingMl == 0 ||
        etaAt == null ||
        !etaAt!.isAfter(now)) {
      return null;
    }
    return etaAt;
  }
}

class PatientStatus {
  final int patientId;
  final String name, bedLabel, nurseName, color;
  final bool deviceOnline;
  final DateTime? serverTime;
  final List<Infusion> infusions;

  PatientStatus.fromJson(Map<String, dynamic> j)
    : patientId = j['patient']['id'],
      name = j['patient']['name'] ?? '',
      bedLabel = j['patient']['bedLabel'] ?? '',
      nurseName = j['patient']['nurseName'] ?? '',
      color = j['color'] ?? 'GRAY',
      deviceOnline = j['deviceOnline'] ?? false,
      serverTime = DateTime.tryParse(j['serverTime'] ?? ''),
      infusions = ((j['infusions'] as List?) ?? []).map((e) => Infusion.fromJson(e)).toList();

  List<Infusion> get active => infusions.where((i) => i.active).toList();

  // 이전 서버의 안내에는 실제 확인되지 않은 방문 약속이 포함될 수 있다.
  String get caution {
    final warnings = active.where((i) => i.color == 'ORANGE' && i.measured);
    if (!deviceOnline || warnings.isEmpty) return '수액 상태를 간호사에게 확인해 주세요.';
    if (warnings.any((i) => i.remainingPct! >= 30)) return '수액 속도를 간호사에게 확인해 주세요.';
    return '수액이 얼마 남지 않았어요. 간호사에게 알려 주세요.';
  }

  /// 경보를 먼저, 같은 상태에서는 종료 예상이 빠른 순으로 표시한다.
  /// 같은 값이거나 예상이 없으면 잔량과 채널 번호로 순서를 고정한다.
  Infusion? get main {
    final now = serverTime ?? DateTime.now();
    int priority(Infusion i) {
      if (i.urgent) return 0;
      if (!deviceOnline || !i.measured) return 3;
      return i.color == 'ORANGE' ? 1 : 2;
    }

    final candidates = active.where((i) => i.urgent || (deviceOnline && i.status == 'RUNNING')).toList();
    candidates.sort((a, b) {
      final order = priority(a).compareTo(priority(b));
      if (order != 0) return order;
      final x = a.estimateAt(now), y = b.estimateAt(now);
      if (x == null && y != null) return 1;
      if (x != null && y == null) return -1;
      if (x != null && y != null && !x.isAtSameMomentAs(y)) return x.compareTo(y);
      final pct = (a.remainingPct ?? double.infinity).compareTo(b.remainingPct ?? double.infinity);
      return pct != 0 ? pct : a.channel.compareTo(b.channel);
    });
    return candidates.firstOrNull;
  }
}

class Notice {
  final int id;
  final String type, message, status;
  final DateTime createdAt;
  Notice.fromJson(Map<String, dynamic> j)
    : id = j['id'],
      type = j['type'],
      message = switch (j['type']) {
        'FREE_FLOW' || 'OCCLUSION' => '수액 흐름에 이상이 감지됐어요',
        'EMPTY' => '수액 소진 알림이 발생했어요',
        'NURSE_CALL' => '간호사를 호출했어요',
        _ => j['message'] as String,
      },
      status = j['status'],
      createdAt = DateTime.parse(j['createdAt']);

  String get statusText => switch (status) {
    'OPEN' => '확인 대기',
    'ACKED' => '간호사 확인',
    'RESOLVED' => '종료',
    _ => '상태 확인 중',
  };
}
