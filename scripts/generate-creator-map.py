"""Generate the seven-region SVG map from the Census county ZIP (requires pyshp and Shapely >= 2.1).

Download cb_2024_us_county_500k.zip from the Census Bureau's 2024 Cartographic
Boundary Files and pass its local path as the only argument.
"""

import json
import sys
from pathlib import Path

import shapefile
from shapely import coverage_is_valid, coverage_simplify, union_all
from shapely.geometry import Point, shape


REGIONS = [
    ('north', (-92.73, 32.49),
     'Bienville, Bossier, Caddo, Claiborne, De Soto, Red River, Webster, Caldwell, Jackson, Lincoln, '
     'Ouachita, Union, East Carroll, Franklin, Madison, Morehouse, Richland, Tensas, West Carroll'),
    ('central', (-92.82, 31.53),
     'Natchitoches, Sabine, Vernon, Avoyelles, Catahoula, Concordia, Grant, LaSalle, Rapides, Winn'),
    ('southwest', (-93.17, 30.38),
     'Allen, Beauregard, Calcasieu, Cameron, Jefferson Davis'),
    ('acadiana', (-92.08, 30.23),
     'Acadia, Evangeline, Iberia, Lafayette, St. Landry, St. Martin, Vermilion, Assumption, Lafourche, '
     'St. Mary, Terrebonne'),
    ('baton-rouge', (-91.18, 30.64),
     'Ascension, East Baton Rouge, East Feliciana, Iberville, Livingston, Pointe Coupee, St. Helena, '
     'West Baton Rouge, West Feliciana, St. Charles, St. James, St. John the Baptist'),
    ('northshore', (-90.20, 30.66),
     'St. Tammany, Tangipahoa, Washington'),
    ('new-orleans', (-89.80, 29.76),
     'Jefferson, Orleans, Plaquemines, St. Bernard'),
]


def map_data(regions):
    state = union_all([area for _, _, area in regions])
    west, south, east, north = state.bounds
    padding = 14

    def project(longitude, latitude):
        return (round((longitude - west) * 85.7 + padding, 2),
                round((north - latitude) * 100 + padding, 2))

    def path(area):
        polygons = area.geoms if area.geom_type == 'MultiPolygon' else [area]
        return ''.join(
            'M' + ' '.join(f'{x_coord:g},{y_coord:g}' for x_coord, y_coord in
                           (project(*point) for point in list(ring.coords)[:-1])) + 'Z'
            for polygon in polygons for ring in (polygon.exterior, *polygon.interiors)
        )

    features = {}
    for region_id, anchor, area in regions:
        if not area.covers(Point(anchor)):
            raise ValueError(f'Map label for {region_id} falls outside its region')
        features[region_id] = {'anchor': project(*anchor), 'path': path(area)}
    width, height = project(east, south)
    return {
        'source': 'U.S. Census Bureau, 2024 Cartographic Boundary Files, Counties (1:500,000)',
        'viewBox': f'0 0 {width + padding:g} {height + padding:g}',
        'outline': path(state),
        'regions': features,
    }


def encode_map(data):
    encode = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    features = ',\n'.join(f'    {encode(key)}: {encode(value)}' for key, value in data['regions'].items())
    return '\n'.join(['{', f'  "source": {encode(data["source"])},',
                      f'  "viewBox": {encode(data["viewBox"])},', f'  "outline": {encode(data["outline"])},',
                      '  "regions": {', features, '  }', '}']) + '\n'


def main():
    with shapefile.Reader(sys.argv[1]) as reader:
        parishes = {entry.record.NAME: shape(entry.shape.__geo_interface__)
                    for entry in reader.iterShapeRecords() if entry.record.STATEFP == '22'}

    names = [name for *_, members in REGIONS for name in members.split(', ')]
    if len(names) != 64 or set(names) != parishes.keys():
        raise ValueError('Every Louisiana parish must appear in exactly one region')
    if not coverage_is_valid(list(parishes.values())):
        raise ValueError('Source parish boundaries do not form a valid coverage')

    parishes = dict(zip(parishes, coverage_simplify(list(parishes.values()), 0.001)))
    regions = [(region_id, anchor, union_all([parishes[parish] for parish in members.split(', ')]))
               for region_id, anchor, members in REGIONS]
    output = Path(__file__).resolve().parents[1] / 'src/lib/louisiana-creator-map.json'
    output.write_text(encode_map(map_data(regions)), encoding='utf-8')


if __name__ == '__main__':
    main()
