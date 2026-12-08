shader_type sky;
// Static, low-cost port of the Web stadium-fx.js atmosphere and stars.
// No sky mesh, depth writes or additional geometry per star.
uniform bool night_game = true;
uniform bool web_match_visual = false;
uniform vec4 day_zenith : source_color = vec4(0.31,0.54,0.79,1.0);
uniform vec4 day_horizon : source_color = vec4(0.77,0.85,0.91,1.0);
uniform vec4 night_zenith : source_color = vec4(0.025,0.060,0.14,1.0);
uniform vec4 night_horizon : source_color = vec4(0.13,0.22,0.33,1.0);
float hash21(vec2 p) {
	p = fract(p * vec2(123.34,456.21));
	p += dot(p,p+45.32);
	return fract(p.x*p.y);
}
float noise2(vec2 p) {
	vec2 i=floor(p),f=fract(p);
	f=f*f*(3.0-2.0*f);
	return mix(mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x),mix(hash21(i+vec2(0.0,1.0)),hash21(i+vec2(1.0,1.0)),f.x),f.y);
}
void sky() {
	vec3 d = normalize(EYEDIR);
	float h = d.y;
	float az = atan(d.x,d.z);
	vec3 horizon = night_game ? night_horizon.rgb : day_horizon.rgb;
	vec3 zenith = night_game ? night_zenith.rgb : day_zenith.rgb;
	vec3 mid = mix(horizon,zenith,0.56);
	vec3 col = h<0.16 ? mix(horizon,mid,smoothstep(-0.04,0.16,h)) : mix(mid,zenith,smoothstep(0.16,0.68,h));
	if (web_match_visual && night_game) {
		// v323 stadium-fx.js: horizon glow and small white/warm stars.
		float stadium_glow=exp(-max(0.0,h+0.02)*9.5)*(0.55+0.45*cos(az*2.0));
		col+=vec3(0.10,0.19,0.30)*stadium_glow;
		if(h>0.08){
			vec2 st=vec2((az/6.2831853+0.5)*180.0,h*52.0);
			vec2 cell=vec2(mod(floor(st.x),180.0),floor(st.y));
			float rnd=hash21(cell);
			vec2 offset=(vec2(hash21(cell+7.1),hash21(cell+13.7))-0.5)*0.6;
			float star=(1.0-smoothstep(0.012,0.09,length(fract(st)-0.5-offset)))*smoothstep(0.08,0.28,h)*0.72;
			vec3 tint=mix(vec3(0.82,0.90,1.0),vec3(1.0,0.95,0.82),fract(rnd*17.0));
			col+=tint*star*0.85*step(0.86,rnd);
		}
	} else if (web_match_visual && !night_game && h>0.03) {
		vec2 uv=d.xz/max(0.22,h+0.16)*1.45;
		float c=noise2(uv)*0.62+noise2(uv*2.3+4.1)*0.38;
		float cloud=smoothstep(0.53,0.82,c)*smoothstep(0.03,0.16,h)*(1.0-smoothstep(0.24,0.62,h));
		col=mix(col,vec3(0.97,0.99,1.0),cloud*0.60);
	} else if (night_game && h>0.025) {
		vec2 st = vec2((az/6.2831853+0.5)*180.0,h*52.0);
		vec2 cell = vec2(mod(floor(st.x),180.0),floor(st.y));
		vec2 offset = (vec2(hash21(cell+7.1),hash21(cell+13.7))-0.5)*0.60;
		float star = 1.0-smoothstep(0.025,0.13,length(fract(st)-0.5-offset));
		col += vec3(0.80,0.88,1.0)*star*step(0.86,hash21(cell))*smoothstep(0.025,0.18,h)*0.64;
	}
	COLOR = col;
}
