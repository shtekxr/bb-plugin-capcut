"""Material type knowledge: where search-side types land, URI allowlists, attribute-family resources. Does not touch draft structure."""

# Search-side material type -> draft segment type. The draft has no material layer;
# this table only maps a search result onto its entry point. The implementations work
# by segment type and do not depend on it.
MATERIAL_SEGMENT = {
    'music': 'AUDIO',
    'sound_effect': 'AUDIO',
    'video_effect': 'VIDEO_EFFECT',
    # Character effects are ordinary video effects in the protocol, with no type of their own.
    'face_effect': 'VIDEO_EFFECT',
    'filter': 'COLOR_FILTER',
    'text_template': 'TEXT_TEMPLATE',
    # Media carried by the segment itself, not from material search; photo and video differ only in meta_type.
    'video': 'VIDEO',
    'photo': 'VIDEO',
}

# Allowlist of URI schemes for a segment's own source, by segment type.
SEGMENT_SOURCE_SCHEMES = {
    'VIDEO': ('vid', 'tos', 'asset'),
    'AUDIO': ('sid', 'tos', 'vid', 'asset'),
    'VIDEO_EFFECT': ('vimo',),
    'COLOR_FILTER': ('vimo',),
    'TEXT_TEMPLATE': ('vimo',),
}

# Search-side material type -> which attribute key it occupies on the host segment.
# The material name and the attribute key can differ (text_effect lives on flower);
# companion_keys must be cleared along with it on removal.
ATTRIBUTE_SOURCES = {
    'font': {'key': 'font', 'host_type': 'TEXT', 'schemes': ('vimo',)},
    'text_effect': {'key': 'flower', 'host_type': 'TEXT', 'schemes': ('vimo',)},
    'transition': {
        'key': 'transition', 'host_type': 'VIDEO', 'schemes': ('vimo',),
        'companion_keys': ('transition.duration.ms', 'transition.overlap'),
    },
}

# Attribute key -> material name, for locating an entry when an attribute key is passed.
ATTRIBUTE_BY_KEY = {entry['key']: name for name, entry in ATTRIBUTE_SOURCES.items()}


def _check_scheme(source, label, schemes):
    """Accept a full resource URI whose scheme suits its target."""
    if not isinstance(source, str):
        raise ValueError('source must be a resource URI string')
    scheme, separator, tail = source.partition('://')
    if not separator or not tail:
        raise ValueError('source must be a full URI such as "' + schemes[0]
                         + '://<id>", got ' + repr(source))
    if scheme not in schemes:
        raise ValueError('Scheme ' + scheme + ' is not valid for ' + label
                         + '; expected one of ' + ', '.join(schemes))
    return source


def check_segment_uri(source, segment_type):
    """Accept a URI for a segment's own media, keyed by the segment type."""
    schemes = SEGMENT_SOURCE_SCHEMES.get(segment_type)
    if schemes is None:
        raise ValueError('Segment type ' + segment_type + ' carries no media source')
    return _check_scheme(source, segment_type, schemes)


def check_attribute_uri(source, material_type):
    """Accept a URI for a resource written on a host segment's attribute."""
    entry = ATTRIBUTE_SOURCES.get(material_type)
    if entry is None:
        raise ValueError(material_type + ' is not an attribute material')
    return _check_scheme(source, entry['key'], entry['schemes'])


def attribute_keys(material_type):
    """Every key an attribute-family material occupies: the primary key plus its companions."""
    entry = ATTRIBUTE_SOURCES[material_type]
    return (entry['key'],) + tuple(entry.get('companion_keys', ()))


# When a TEXT has no font the cloud fills in one that cannot be rendered, leaving
# the whole text unusable on the web, so every TEXT must carry a fallback.
# This font renders both Chinese and English; verified in practice.
DEFAULT_FONT = 'vimo://7317175475195875841'
DEFAULT_FONT_SIZE = 6

TEXT_STYLE_KEYS = frozenset({
    'font', 'flower', 'font_size', 'alignment', 'line_max_width',
    'text_color', 'border_color', 'border_width', 'border_alpha'})


def text_style(style):
    """Validate TEXT style keys and URIs, filling in the default font and size."""
    style = dict(style or {})
    if style.keys() - TEXT_STYLE_KEYS:
        raise ValueError('Unsupported text_style field')
    for material_type, entry in ATTRIBUTE_SOURCES.items():
        if entry['host_type'] == 'TEXT' and entry['key'] in style:
            style[entry['key']] = check_attribute_uri(style[entry['key']], material_type)
    style.setdefault('font', DEFAULT_FONT)
    style.setdefault('font_size', DEFAULT_FONT_SIZE)
    return style
