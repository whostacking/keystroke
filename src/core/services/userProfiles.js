import { apiGet } from './api.js';
import { getSiteInfo } from './siteinfo.js';

/**
 * UserProfileV2 answers one user per request:
 * action=query&list=queryuserprofilev2&user_name=<name> returns
 * query: [ { 'profile-avatar': …, 'profile-aboutme': … } ].
 * A failure only loses that user's profile.
 *
 * @param {string[]} names User names without the User: prefix
 * @param {AbortSignal} signal
 * @return {Promise<Object[]>} Profiles in the same order as names
 */
export function getProfiles( names, signal ) {
	return getSiteInfo().then( ( info ) => Promise.all( names.map( ( name ) => (
		info.extensions.includes( 'UserProfileV2' ) ?
			// eslint-disable-next-line camelcase
			apiGet( { action: 'query', list: 'queryuserprofilev2', user_name: name }, signal )
				.then( ( data ) => ( data.query && data.query[ 0 ] ) || {}, () => ( {} ) ) :
			{}
	) ) ), () => names.map( () => ( {} ) ) );
}

/**
 * The API always returns profile-avatar, but users without an uploaded
 * picture get the extension's bundled default.png.
 *
 * @param {Object} profile
 * @return {string} Usable avatar URL, or '' when there is none
 */
export function profileAvatar( profile ) {
	const url = profile && profile[ 'profile-avatar' ];
	return typeof url === 'string' && url && !/\/default\.png(?:[?#]|$)/i.test( url ) ? url : '';
}
