import { bbox } from "@turf/bbox";
import { booleanContains } from "@turf/boolean-contains";
import Rbush from "rbush";
import { readConfigSync } from "#core/config";

export default class {
    #datasets;
    #tree;

    constructor ( datasets ) {
        this.#datasets = datasets;

        this.#datasets.resources.countriesGeoJson.on( "update", resource => this.#buildTree() );

        this.#buildTree();
    }

    // public
    getCountryByCoordinates ( coordinates ) {
        if ( !Array.isArray( coordinates ) ) coordinates = [ coordinates.longitude, coordinates.latitude ];

        const polygons = this.#tree.search( {
            "minX": coordinates[ 0 ],
            "minY": coordinates[ 1 ],
            "maxX": coordinates[ 0 ],
            "maxY": coordinates[ 1 ],
        } );

        const point = { "type": "Point", coordinates };

        for ( const polygon of polygons ) {
            if ( booleanContains( polygon, point ) ) {
                return polygon.country_iso2;
            }
        }
    }

    // private
    #buildTree () {
        const json = readConfigSync( this.#datasets.resources.countriesGeoJson.getResourcePath( "countries.geo.json" ) );

        this.#tree = new Rbush( 7 );

        for ( const feature of json.features ) {
            const countryIso2 = feature.properties.ISO_A2;

            const multipolygon = feature.geometry.type === "MultiPolygon"
                ? feature.geometry.coordinates
                : [ feature.geometry.coordinates ];

            for ( const coordinates of multipolygon ) {
                const _bbox = bbox( { "type": "Polygon", coordinates } );

                const record = {
                    "country_iso2": countryIso2,
                    "type": "Polygon",
                    "minX": _bbox[ 0 ],
                    "minY": _bbox[ 1 ],
                    "maxX": _bbox[ 2 ],
                    "maxY": _bbox[ 3 ],
                    coordinates,
                };

                this.#tree.insert( record );
            }
        }
    }
}
