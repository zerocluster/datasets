import { area } from "@turf/area";
import earcut from "earcut";
import sql from "#core/sql";
import Resources from "./resources.js";

export default class {
    #dataDir;
    #resources;
    #dbh;

    constructor ( { dataDir } ) {
        this.#dataDir = dataDir;
    }

    // public
    async init () {
        this.#resources = new Resources( this.#dataDir );

        const res = await this.#resources.init();
        if ( !res.ok ) return res;

        this.#dbh = this.#resources.cacheDbh;

        return result( 200 );
    }

    async [ "API_triangulate" ] ( id ) {
        const geojson = this.#dbh.selectRow( sql`SELECT geojson FROM osm WHERE id = ?`, [ id ] ).data.geojson;

        if ( geojson.type === "Polygon" ) geojson.coordinates = [ geojson.coordinates ];

        const triangles = [];

        let totalArea = 0;

        for ( const polygon of geojson.coordinates ) {
            const vertexes = polygon[ 0 ];

            const _triangles = earcut( vertexes.flat() );

            for ( let n = 0; n < _triangles.length; n += 3 ) {
                const v1 = vertexes[ _triangles[ n ] ],
                    v2 = vertexes[ _triangles[ n + 1 ] ],
                    v3 = vertexes[ _triangles[ n + 2 ] ];

                const triangle = {
                    "type": "Polygon",
                    "properties": {},
                    "coordinates": [ [ v1, v2, v3 ] ],
                };

                triangle.properties.area = area( triangle );

                totalArea += triangle.properties.area;

                triangles.push( triangle );
            }
        }

        const values = [];
        let max = 0;

        for ( const triangle of triangles ) {
            max += triangle.properties.area / totalArea;

            values.push( {
                "geotarget_id": id,
                max,
                "point1_x": triangle.coordinates[ 0 ][ 0 ][ 0 ],
                "point1_y": triangle.coordinates[ 0 ][ 0 ][ 1 ],
                "point2_x": triangle.coordinates[ 0 ][ 1 ][ 0 ],
                "point2_y": triangle.coordinates[ 0 ][ 1 ][ 1 ],
                "point3_x": triangle.coordinates[ 0 ][ 2 ][ 0 ],
                "point3_y": triangle.coordinates[ 0 ][ 2 ][ 1 ],
            } );
        }

        this.#dbh.do( sql`DELETE FROM osm_triangle WHERE geotarget_id = ?`, [ id ] );
        this.#dbh.do( sql`INSERT INTO osm_triangle`.VALUES( values ) );

        return result( 200 );
    }
}
