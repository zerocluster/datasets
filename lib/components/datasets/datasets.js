import externalResources from "#core/external-resources";
import CountryByCoordinates from "./datasets/get-country-by-coordinates.js";
import OsmRandomCoordinates from "./datasets/get-osm-random-coordinates.js";
import Resources from "./datasets/resources.js";

export default class Datasets {
    #app;
    #config;
    #dataDir;
    #resources;
    #countryByCoordinates;
    #osmRandomCoordinates;

    constructor ( app, config ) {
        this.#app = app;
        this.#config = config;
    }

    // properties
    get app () {
        return this.#app;
    }

    get config () {
        return this.#config;
    }

    get dataDir () {
        return this.#dataDir;
    }

    get resources () {
        return this.#resources;
    }

    // public
    async init () {
        this.#dataDir = await this.app.env.createDataDir( "datasets" );

        this.#resources = new Resources( this.#dataDir );

        const res = await this.#resources.init();
        if ( !res.ok ) return res;

        this.#countryByCoordinates = new CountryByCoordinates( this );
        this.#osmRandomCoordinates = new OsmRandomCoordinates( this );

        return result( 200 );
    }

    async start () {

        // listen for resources update event
        externalResources.on( "update", this.#onUpdate.bind( this ) );

        // start threads
        const res = await this.app.threads.startThread( {
            "name": "datasets",
            "numberOfThreads": 1,
            "module": new URL( "datasets/worker.js", import.meta.url ),
            "args": [
                {
                    "dataDir": this.#dataDir,
                },
            ],
        } );
        if ( !res.ok ) return res;

        return result( 200 );
    }

    getCountryByCoordinates ( coordinates ) {
        return this.#countryByCoordinates.getCountryByCoordinates( coordinates );
    }

    getOsmRandomCoordinates ( geoTargetId ) {
        return this.#osmRandomCoordinates.getOsmRandomCoordinates( geoTargetId );
    }

    // private
    #onUpdate ( resource ) {

        // each instance of datasets sends events to own clients on update
        this.app.publishToRpc( "update", resource.name );
    }
}
