/// 서버 /api/v1/me/status 응답 (Views.PatientStatus)
class Infusion {
  final int id, channel, dripSet;
  final String drugName, status, color;
  final double volumeMl, remainingPct;
  final double? rxRateMlh, remainingMl, flowMlh;
  final DateTime? etaAt;
  final String? phase, label;

  Infusion.fromJson(Map<String, dynamic> j)
      : id = j['id'],
        channel = j['channel'],
        dripSet = j['dripSet'] ?? 20,
        drugName = j['drugName'] ?? '',
        status = j['status'] ?? '',
        color = j['color'] ?? 'GRAY',
        volumeMl = (j['volumeMl'] as num?)?.toDouble() ?? 0,
        remainingPct = (j['remainingPct'] as num?)?.toDouble() ?? 0,
        rxRateMlh = (j['rxRateMlh'] as num?)?.toDouble(),
        remainingMl = (j['remainingMl'] as num?)?.toDouble(),
        flowMlh = (j['flowMlh'] as num?)?.toDouble(),
        etaAt = j['etaAt'] == null ? null : DateTime.parse(j['etaAt']),
        phase = j['phase'],
        label = j['label'];

  bool get active => status == 'PRESCRIBED' || status == 'RUNNING' || status == 'PAUSED';
}

class PatientStatus {
  final int patientId;
  final String name, bedLabel, nurseName, color, friendlyText;
  final bool deviceOnline;
  final List<Infusion> infusions;

  PatientStatus.fromJson(Map<String, dynamic> j)
      : patientId = j['patient']['id'],
        name = j['patient']['name'] ?? '',
        bedLabel = j['patient']['bedLabel'] ?? '',
        nurseName = j['patient']['nurseName'] ?? '',
        color = j['color'] ?? 'GRAY',
        friendlyText = j['friendlyText'] ?? '',
        deviceOnline = j['deviceOnline'] ?? false,
        infusions = ((j['infusions'] as List?) ?? []).map((e) => Infusion.fromJson(e)).toList();

  List<Infusion> get active => infusions.where((i) => i.active).toList();

  /// 헤더에 크게 보여 줄 대표 투여: 가장 먼저 끝나는 진행 중 투여
  Infusion? get main {
    final a = active;
    if (a.isEmpty) return null;
    a.sort((x, y) => x.remainingPct.compareTo(y.remainingPct));
    return a.first;
  }
}

class Notice {
  final int id;
  final String type, message, status;
  final DateTime createdAt;
  Notice.fromJson(Map<String, dynamic> j)
      : id = j['id'],
        type = j['type'],
        message = j['message'],
        status = j['status'],
        createdAt = DateTime.parse(j['createdAt']);
}
