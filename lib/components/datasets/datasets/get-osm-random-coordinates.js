import sql from "#core/sql";

const SQL = {
    "get": sql`
SELECT
    point1_x,
    point1_y,
    point2_x,
    point2_y,
    point3_x,
    point3_y
FROM
    osm_triangle
WHERE
    geotarget_id = ?
    AND max >= ?
`.prepare(),
};

export default class {
    #datasets;
    #dbh;

    constructor ( datasets ) {
        this.#datasets = datasets;

        this.#dbh = this.#datasets.resources.cacheDbh;
    }

    // public
    getGeoTargetRandomCoordinates ( geoTargetId ) {
        const triangle = this.#getTriangle( geoTargetId );

        if ( !triangle ) return;

        const point = this.#getRandomPoinOnTriangle( triangle );

        return point;
    }

    // private
    #getTriangle ( geoTargetId ) {
        const probability = Math.random(),
            coords = this.#dbh.selectRow( SQL.get, [ geoTargetId, probability ] );

        // no triangles
        if ( !coords.data ) return;

        return {
            "type": "Polygon",
            "coordinates": [
                [

                    //
                    [ coords.data.point1_x, coords.data.point1_y ],
                    [ coords.data.point2_x, coords.data.point2_y ],
                    [ coords.data.point3_x, coords.data.point3_y ],
                ],
            ],
        };
    }

    #getRandomPoinOnTriangle ( triangle ) {
        const coords = triangle.coordinates[ 0 ],
            x = Math.random(),
            y = Math.random(),
            q = Math.abs( x - y ),
            s = q,
            t = 0.5 * ( x + y - q ),
            u = 1 - 0.5 * ( q + x + y );

        return {
            "longitude": s * coords[ 0 ][ 0 ] + t * coords[ 1 ][ 0 ] + u * coords[ 2 ][ 0 ],
            "latitude": s * coords[ 0 ][ 1 ] + t * coords[ 1 ][ 1 ] + u * coords[ 2 ][ 1 ],
        };
    }
}
