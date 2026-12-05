import url from "node:url";
import externalResources from "#core/external-resources";
import sql from "#core/sql";

const countriesGeoJson = await externalResources.add( "zerocluster/datasets/resources/countries-geo-json" ).check(),
    datasets = await externalResources.add( "zerocluster/datasets/resources/datasets" ).check(),
    geotargets = await externalResources.add( "corejslib/core/resources/google-geotargets" ).check();

export default class Resources {
    #dataDir;
    #countriesGeoJson = countriesGeoJson;
    #datasets = datasets;
    #geotargets = geotargets;
    #datasetsDbh;
    #geotargetsDbh;
    #cacheDbh;

    constructor ( dataDir ) {
        this.#dataDir = dataDir;
    }

    // properties
    get countriesGeoJson () {
        return this.#countriesGeoJson;
    }

    get datasets () {
        return this.#datasets;
    }

    get datasetsDbh () {
        return this.#datasetsDbh;
    }

    get geotargets () {
        return this.#geotargets;
    }

    get geotargetsDbh () {
        return this.#geotargetsDbh;
    }

    get cacheDbh () {
        return this.#cacheDbh;
    }

    // public
    async init () {
        this.#datasetsDbh = await this.#createDbh( this.#datasets, "datasets.sqlite" );

        this.#datasets.on( "update", async () => {
            await this.#datasetsDbh.destroy();

            this.#datasetsDbh = await this.#createDbh( this.#datasets, "datasets.sqlite" );
        } );

        this.#geotargetsDbh = await this.#createDbh( this.#geotargets, "google-geotargets.sqlite" );

        this.#geotargets.on( "update", async () => {
            await this.#geotargetsDbh.destroy();

            this.#geotargetsDbh = await this.#createDbh( this.#geotargets, "google-geotargets.sqlite" );
        } );

        // cache
        this.#cacheDbh = sql.new( url.pathToFileURL( this.#dataDir + "/cache.sqlite" ) );

        const res = await this.#cacheDbh.schema.migrate( new URL( "cache-db", import.meta.url ) );
        if ( !res.ok ) return res;

        return result( 200 );
    }

    // private
    async #createDbh ( resource, file ) {
        const _url = url.pathToFileURL( resource.getResourcePath( file ) );

        _url.searchParams.set( "mode", "ro" );

        return sql.new( _url );
    }
}
