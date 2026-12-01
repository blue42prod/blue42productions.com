"""Generate the creator map from the Census county ZIP (requires pyshp and Shapely >= 2.1).

Download cb_2024_us_county_500k.zip from the Census Bureau's 2024 Cartographic
Boundary Files and pass its local path as the only argument.
"""

import json
import sys
from pathlib import Path

import shapefile
from shapely import coverage_is_valid, coverage_simplify, union_all
from shapely.geometry import Point, mapping, shape


AREAS = [
    ('northwest', 'Northwest Louisiana', 'Northwest', ['north'], [-93.68, 32.52],
     'Bienville, Bossier, Caddo, Claiborne, De Soto, Red River, Webster'),
    ('north-central', 'North Central Louisiana', 'North Central', ['north'], [-92.50, 32.77],
     'Caldwell, Jackson, Lincoln, Ouachita, Union'),
    ('northeast', 'Northeast Louisiana', 'Northeast', ['north'], [-91.48, 32.42],
     'East Carroll, Franklin, Madison, Morehouse, Richland, Tensas, West Carroll'),
    ('west-central', 'West Central Louisiana', 'West Central', ['central'], [-93.44, 31.55],
     'Natchitoches, Sabine, Vernon'),
    ('central', 'Central Louisiana', 'Central', ['central'], [-92.38, 31.57],
     'Avoyelles, Catahoula, Concordia, Grant, LaSalle, Rapides, Winn'),
    ('southwest', 'Southwest Louisiana', 'Southwest', ['southwest'], [-93.28, 30.36],
     'Allen, Beauregard, Calcasieu, Cameron, Jefferson Davis'),
    ('acadiana', 'Acadiana', 'Acadiana', ['acadiana'], [-92.11, 30.34],
     'Acadia, Evangeline, Iberia, Lafayette, St. Landry, St. Martin, Vermilion'),
    ('capital-area', 'Baton Rouge & Capital Area', 'Baton Rouge', ['baton-rouge'], [-91.43, 30.79],
     'Ascension, East Baton Rouge, East Feliciana, Iberville, Livingston, Pointe Coupee, St. Helena, West Baton Rouge, West Feliciana'),
    ('northshore', 'Northshore', 'Northshore', ['northshore'], [-90.05, 30.65],
     'St. Tammany, Tangipahoa, Washington'),
    ('river-parishes', 'River Parishes', 'River Parishes', ['baton-rouge', 'new-orleans'], [-90.54, 30.08],
     'St. Charles, St. James, St. John the Baptist'),
    ('bayou', 'Bayou & Coast', 'Bayou', ['acadiana', 'new-orleans'], [-90.75, 29.43],
     'Assumption, Lafourche, St. Mary, Terrebonne'),
    ('new-orleans', 'Greater New Orleans', 'New Orleans', ['new-orleans'], [-89.64, 29.66],
     'Jefferson, Orleans, Plaquemines, St. Bernard'),
]


def compact(coordinates):
    if isinstance(coordinates, (tuple, list)):
        return [compact(value) for value in coordinates]
    return round(coordinates, 5)


def geometry(geom):
    raw = mapping(geom)
    return {'type': raw['type'], 'coordinates': compact(raw['coordinates'])}


def main():
    with shapefile.Reader(sys.argv[1]) as reader:
        parishes = {entry.record.NAME: shape(entry.shape.__geo_interface__)
                    for entry in reader.iterShapeRecords() if entry.record.STATEFP == '22'}

    names = [name for *_, members in AREAS for name in members.split(', ')]
    if len(names) != 64 or set(names) != parishes.keys():
        raise ValueError('Every Louisiana parish must appear in exactly one coverage area')
    if not coverage_is_valid(list(parishes.values())):
        raise ValueError('Source parish boundaries do not form a valid coverage')

    parishes = dict(zip(parishes, coverage_simplify(list(parishes.values()), 0.001)))
    state = union_all(list(parishes.values()))
    parish_lines = union_all([parish.boundary for parish in parishes.values()]).difference(state.boundary)
    features = []
    for area_id, name, label, regions, anchor, members in AREAS:
        area = union_all([parishes[parish] for parish in members.split(', ')])
        if not area.covers(Point(anchor)):
            raise ValueError(f'Map label for {name} falls outside its area')
        features.append({'type': 'Feature', 'properties': {'id': area_id, 'name': name, 'label': label,
                         'regions': regions, 'anchor': anchor}, 'geometry': geometry(area)})

    output = Path(__file__).resolve().parents[1] / 'src/lib/louisiana-creator-map.json'
    encode = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    lines = ['{', '  "source": "U.S. Census Bureau, 2024 Cartographic Boundary Files, Counties (1:500,000)",',
             f'  "outline": {encode(geometry(state))},', f'  "parishLines": {encode(geometry(parish_lines))},',
             '  "areas": [', ',\n'.join(f'    {encode(feature)}' for feature in features), '  ]', '}']
    output.write_text('\n'.join(lines) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
